import { Link, useSearchParams } from "react-router";
import { useResetPasswordForm } from "@furniro/ui";
import { useResetPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

// The logic of the form comes from @furniro/ui (shared with the shop)
export function ResetPasswordPage() {
  const [resetPassword] = useResetPasswordMutation();
  // The token comes in the link of the email: /reset-password?token=...
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { register, errors, isSubmitting, message, onSubmit } = useResetPasswordForm((password) =>
    resetPassword({ token, password }).unwrap(),
  );

  return (
    <section className={styles.page}>
      <div className={styles.imagePanel}>
        <span className={styles.accent} aria-hidden="true" />
        <p className={styles.brand}>BackOffice</p>
      </div>

      <div className={styles.formPanel}>
        {message ? (
          <>
            <h1 className={styles.title}>Contraseña cambiada</h1>
            <output className={styles.subtitle}>{message}</output>
            <Link to="/login" className={styles.link}>
              Ir a iniciar sesión
            </Link>
          </>
        ) : (
          <>
            <h1 className={styles.title}>Elige tu contraseña nueva</h1>

            <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
              <div className={styles.field}>
                <label htmlFor="password" className={styles.label}>
                  Nueva contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  className={styles.input}
                  aria-invalid={errors.password ? "true" : "false"}
                  {...register("password")}
                />
                {errors.password && <p className={styles.error}>{errors.password.message}</p>}
              </div>

              <div className={styles.field}>
                <label htmlFor="confirmPassword" className={styles.label}>
                  Repite la contraseña
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  className={styles.input}
                  aria-invalid={errors.confirmPassword ? "true" : "false"}
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className={styles.error}>{errors.confirmPassword.message}</p>
                )}
              </div>

              {errors.root && (
                <p className={styles.error} role="alert">
                  {errors.root.message}
                </p>
              )}

              <button type="submit" className={styles.submit} disabled={isSubmitting}>
                Cambiar contraseña
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
