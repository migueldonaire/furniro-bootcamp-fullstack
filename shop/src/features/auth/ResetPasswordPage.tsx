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
  // Both passwords must be the same (like in RegisterPage)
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

  if (message) {
    return (
      <section className={styles.page}>
        <div className={styles.panel}>
          <h1>Contraseña cambiada</h1>
          <p role="status">{message}</p>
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

        <form
          className={styles.form}
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          noValidate
        >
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
