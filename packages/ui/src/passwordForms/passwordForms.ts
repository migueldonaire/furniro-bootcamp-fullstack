import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// The logic of the "forgot password" and "new password" forms, shared by the shop
// and the backoffice. Each app keeps its own HTML and styles.

type MessageResponse = { message: string };

const forgotPasswordSchema = z.object({
  email: z.string().trim().pipe(z.email("El email no tiene un formato válido")),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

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

// Turns the API error (as RTK Query gives it) into the message the user sees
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

// sendEmail: the call to the API of each app, for example
// (email) => forgotPassword({ email }).unwrap()
export function useForgotPasswordForm(sendEmail: (email: string) => Promise<MessageResponse>) {
  // The message of the API; while it is empty the page shows the form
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

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      const result = await sendEmail(email);
      setMessage(result.message);
    } catch {
      setError("root", { message: "No se ha podido enviar el email. Inténtalo más tarde" });
    }
  });

  return { register, errors, isSubmitting, message, onSubmit };
}

// sendPassword: the call to the API of each app, for example
// (password) => resetPassword({ token, password }).unwrap()
export function useResetPasswordForm(sendPassword: (password: string) => Promise<MessageResponse>) {
  // The message of the API; while it is empty the page shows the form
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

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      const result = await sendPassword(password);
      setMessage(result.message);
    } catch (err: unknown) {
      setError("root", { message: getResetErrorMessage(err) });
    }
  });

  return { register, errors, isSubmitting, message, onSubmit };
}
