import { useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useForgotPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

const forgotPasswordSchema = z.object({
  email: z.string().trim().pipe(z.email("El email no tiene un formato válido")),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

// Same page as in the shop, with the styles of the backoffice login
export function ForgotPasswordPage() {
  const [forgotPassword] = useForgotPasswordMutation();
  // The message of the API; while it is empty we show the form
  const [message, setMessage] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }: ForgotPasswordFormData) => {
    try {
      const result = await forgotPassword({ email, app: "backoffice" }).unwrap();
      setMessage(result.message);
    } catch {
      setError("root", { message: "No se ha podido enviar el email. Inténtalo más tarde" });
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.imagePanel}>
        <span className={styles.accent} aria-hidden="true" />
        <p className={styles.brand}>BackOffice</p>
      </div>

      <div className={styles.formPanel}>
        <h1 className={styles.title}>¿Has olvidado tu contraseña?</h1>

        {message ? (
          <output className={styles.subtitle}>{message}</output>
        ) : (
          <>
            <p className={styles.subtitle}>
              Escribe tu email y te enviaremos un enlace para elegir una contraseña nueva.
            </p>

            <form
              className={styles.form}
              onSubmit={(event) => void handleSubmit(onSubmit)(event)}
              noValidate
            >
              <div className={styles.field}>
                <label htmlFor="email" className={styles.label}>
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@email.com"
                  className={styles.input}
                  aria-invalid={errors.email ? "true" : "false"}
                  {...register("email")}
                />
                {errors.email && <p className={styles.error}>{errors.email.message}</p>}
              </div>

              {errors.root && (
                <p className={styles.error} role="alert">
                  {errors.root.message}
                </p>
              )}

              <button type="submit" className={styles.submit} disabled={isSubmitting}>
                Enviar enlace
              </button>
            </form>
          </>
        )}

        <Link to="/login" className={styles.link}>
          Volver a iniciar sesión
        </Link>
      </div>
    </section>
  );
}
