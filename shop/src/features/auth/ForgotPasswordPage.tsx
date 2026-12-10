import { Link } from "react-router";
import { useForgotPasswordForm } from "@furniro/ui";
import { useForgotPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

// The logic of the form comes from @furniro/ui (shared with the backoffice)
export function ForgotPasswordPage() {
  const [forgotPassword] = useForgotPasswordMutation();
  const { register, errors, isSubmitting, message, onSubmit } = useForgotPasswordForm((email) =>
    forgotPassword({ email }).unwrap(),
  );

  return (
    <section className={styles.page}>
      <div className={styles.panel}>
        <h1>¿Has olvidado tu contraseña?</h1>

        {message ? (
          <output>{message}</output>
        ) : (
          <>
            <p className={styles.subtitle}>
              Escribe tu email y te enviaremos un enlace para elegir una contraseña nueva.
            </p>

            <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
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
                Enviar enlace
              </button>
            </form>
          </>
        )}

        <p className={styles.register}>
          <Link to="/login">Volver a iniciar sesión</Link>
        </p>
      </div>
    </section>
  );
}
