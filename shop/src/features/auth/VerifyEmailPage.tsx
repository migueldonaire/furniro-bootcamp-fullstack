import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useResendVerificationMutation, useVerifyEmailMutation } from "./authApi";
import mailIcon from "../../assets/icons/mail.svg";
import styles from "./RegisterPage.module.css";

const EXPIRED_MESSAGE = "El enlace ha caducado";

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
  const [email, setEmail] = useState("");
  const alreadySent = useRef(false);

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

  const onResend = async () => {
    try {
      const result = await resendVerification({ email }).unwrap();
      setMessage(result.message);
    } catch (err: unknown) {
      setMessage(getErrorMessage(err));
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
            onSubmit={(event) => {
              event.preventDefault();
              void onResend();
            }}
          >
            <div className={styles.field}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                placeholder="tu@ejemplo.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <button type="submit" className={styles.submit}>
              Enviar otro enlace
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
