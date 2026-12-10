import { Link, useSearchParams } from "react-router";
import { useResetPasswordForm } from "@furniro/ui";
import { useResetPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

// The logic of the form comes from @furniro/ui (shared with the backoffice)
export function ResetPasswordPage() {
  const [resetPassword] = useResetPasswordMutation();
  // The token comes in the link of the email: /reset-password?token=...
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { register, errors, isSubmitting, message, onSubmit } = useResetPasswordForm((password) =>
    resetPassword({ token, password }).unwrap(),
  );

  if (message) {
    return (
      <section className={styles.page}>
        <div className={styles.panel}>
          <h1>Contraseña cambiada</h1>
          <output>{message}</output>
          <p className={styles.register}>
            <Link to="/login">Ir a iniciar sesión</Link>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <div className={styles.panel}>
        <h1>Elige tu contraseña nueva</h1>

        <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
          <div className={styles.field}>
            <label htmlFor="password">Nueva contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password && <p className={styles.error}>{errors.password.message}</p>}
          </div>

          <div className={styles.field}>
            <label htmlFor="confirmPassword">Repite la contraseña</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className={styles.error}>{errors.confirmPassword.message}</p>
            )}
          </div>

          {errors.root && (
            <p role="alert" className={styles.error}>
              {errors.root.message}
            </p>
          )}

          <button type="submit" className={styles.submit} disabled={isSubmitting}>
            Cambiar contraseña
          </button>
        </form>
      </div>
    </section>
  );
}
