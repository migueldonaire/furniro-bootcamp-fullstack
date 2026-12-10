import { Link } from "react-router";
import { useForgotPasswordForm } from "@furniro/ui";
import { useForgotPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

// The logic of the form comes from @furniro/ui (shared with the shop)
export function ForgotPasswordPage() {
  const [forgotPassword] = useForgotPasswordMutation();
  const { register, errors, isSubmitting, message, onSubmit } = useForgotPasswordForm((email) =>
    forgotPassword({ email, app: "backoffice" }).unwrap(),
  );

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

            <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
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
