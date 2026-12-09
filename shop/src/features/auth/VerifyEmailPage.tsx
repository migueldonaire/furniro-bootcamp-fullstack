import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useResendVerificationMutation, useVerifyEmailMutation } from "./authApi";
import mailIcon from "../../assets/icons/mail.svg";
import styles from "./VerifyEmailPage.module.css";

const EXPIRED_MESSAGE = "El enlace ha caducado";

const resendSchema = z.object({
  email: z.string().trim().pipe(z.email("El email no es válido")),
});

type ResendFormData = z.infer<typeof resendSchema>;

function getErrorMessage(err: unknown): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "data" in err &&
    typeof err.data === "object" &&
    err.data !== null &&
    "message" in err.data &&
    typeof err.data.message === "string"
  ) {
    return err.data.message;
  }
  return "El enlace no es válido";
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [verifyEmail] = useVerifyEmailMutation();
  const [resendVerification] = useResendVerificationMutation();
  const [message, setMessage] = useState("");
  const [activated, setActivated] = useState(false);
  const alreadySent = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResendFormData>({
    resolver: zodResolver(resendSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (alreadySent.current) return;
    alreadySent.current = true;

    verifyEmail({ token })
      .unwrap()
      .then((result) => {
        setActivated(true);
        setMessage(result.message);
      })
      .catch((err: unknown) => setMessage(getErrorMessage(err)));
  }, [verifyEmail, token]);

  const onResend = async ({ email }: ResendFormData) => {
    try {
      const result = await resendVerification({ email }).unwrap();
      setMessage(result.message);
    } catch {
      setError("root", { message: "No se ha podido reenviar el email" });
    }
  };

  let title = "Activando tu cuenta...";
  if (activated) {
    title = "Cuenta activada";
  } else if (message) {
    title = "No se ha podido activar la cuenta";
  }

  return (
    <section className={styles.page}>
      <div className={styles.side}>
        <span className={styles.line} />
        <h2 className={styles.sideTitle}>Bienvenido a Furniro</h2>
        <p className={styles.sideIntro}>
          Activa tu cuenta y descubre nuestra colección de muebles y decoración para tu hogar.
        </p>
      </div>

      <div className={`${styles.panel} ${styles.done}`}>
        <span className={styles.doneIcon}>
          <img src={mailIcon} alt="" />
        </span>
        <h1>{title}</h1>
        {message && (
          <p role="status" className={styles.doneMessage}>
            {message}
          </p>
        )}

        {activated && (
          <Link to="/login" className={styles.loginButton}>
            Ir a iniciar sesión
          </Link>
        )}

        {message === EXPIRED_MESSAGE && (
          <form
            className={styles.form}
            onSubmit={(event) => void handleSubmit(onResend)(event)}
            noValidate
          >
            <div className={styles.field}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                placeholder="tu@ejemplo.com"
                autoComplete="email"
                {...register("email")}
              />
              {errors.email && <p className={styles.error}>{errors.email.message}</p>}
            </div>
            {errors.root && (
              <p role="alert" className={styles.error}>
                {errors.root.message}
              </p>
            )}
            <button type="submit" className={styles.submit} disabled={isSubmitting}>
              Enviar otro enlace
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
