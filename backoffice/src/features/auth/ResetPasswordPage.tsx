import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useResetPasswordMutation } from "./authApi";
import styles from "./LoginPage.module.css";

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
    confirmPassword: z.string(),
  })
  // Both passwords must be the same
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

// Turns the API error into the message the user sees (like in LoginPage)
function getResetErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "status" in err) {
    if (err.status === 429) {
      return "Demasiados intentos. Espera un minuto";
    }
    if (
      "data" in err &&
      typeof err.data === "object" &&
      err.data !== null &&
      "message" in err.data &&
      typeof err.data.message === "string"
    ) {
      return err.data.message;
    }
  }
  return "No se ha podido cambiar la contraseña";
}

// Same page as in the shop, with the styles of the backoffice login
export function ResetPasswordPage() {
  const [resetPassword] = useResetPasswordMutation();
  // The token comes in the link of the email: /reset-password?token=...
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  // The message of the API; while it is empty we show the form
  const [message, setMessage] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async ({ password }: ResetPasswordFormData) => {
    try {
      const result = await resetPassword({ token, password }).unwrap();
      setMessage(result.message);
    } catch (err: unknown) {
      setError("root", { message: getResetErrorMessage(err) });
    }
  };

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

            <form
              className={styles.form}
              onSubmit={(event) => void handleSubmit(onSubmit)(event)}
              noValidate
            >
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
