import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { useResendVerificationMutation, useVerifyEmailMutation } from "./authApi";
import styles from "./LoginPage.module.css";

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
  const [email, setEmail] = useState("");
  const alreadySent = useRef(false);

  useEffect(() => {
    if (alreadySent.current) return;
    alreadySent.current = true;

    verifyEmail({ token })
      .unwrap()
      .then((result) => setMessage(result.message))
      .catch((err: unknown) => setMessage(getErrorMessage(err)));
  }, [verifyEmail, token]);

  const onResend = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await resendVerification({ email }).unwrap();
      setMessage(result.message);
    } catch (err: unknown) {
      setMessage(getErrorMessage(err));
    }
  };

  return (
    <section className={styles.panel}>
      <h1>Activar la cuenta</h1>
      <p className={styles.subtitle}>{message || "Activando tu cuenta..."}</p>

      {message === EXPIRED_MESSAGE && (
        <form className={styles.form} onSubmit={(event) => void onResend(event)}>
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
    </section>
  );
}
