import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useForgotPasswordForm, useResetPasswordForm } from "./passwordForms";

// Small forms that use the hooks, like the pages of the shop and the backoffice do
function ForgotForm({ sendEmail }: { sendEmail: (email: string) => Promise<{ message: string }> }) {
  const { register, errors, isSubmitting, message, onSubmit } = useForgotPasswordForm(sendEmail);
  if (message) return <output>{message}</output>;
  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <label htmlFor="email">Email</label>
      <input id="email" {...register("email")} />
      {errors.email && <p>{errors.email.message}</p>}
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <button type="submit" disabled={isSubmitting}>
        Enviar enlace
      </button>
    </form>
  );
}

function ResetForm({
  sendPassword,
}: {
  sendPassword: (password: string) => Promise<{ message: string }>;
}) {
  const { register, errors, message, onSubmit } = useResetPasswordForm(sendPassword);
  if (message) return <output>{message}</output>;
  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <label htmlFor="password">Nueva contraseña</label>
      <input id="password" type="password" {...register("password")} />
      {errors.password && <p>{errors.password.message}</p>}
      <label htmlFor="confirmPassword">Repite la contraseña</label>
      <input id="confirmPassword" type="password" {...register("confirmPassword")} />
      {errors.confirmPassword && <p>{errors.confirmPassword.message}</p>}
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <button type="submit">Cambiar contraseña</button>
    </form>
  );
}

function sendEmail(email: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
}

function sendPasswords(password: string, confirmPassword: string) {
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Repite la contraseña"), {
    target: { value: confirmPassword },
  });
  fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
}

describe("useForgotPasswordForm", () => {
  it("sends the email without spaces and shows the message of the API", async () => {
    // Given: the API answers with a message
    const send = vi.fn().mockResolvedValue({ message: "Te hemos enviado un enlace" });
    render(<ForgotForm sendEmail={send} />);

    // When: someone writes an email with spaces around it
    sendEmail("  luis@furniro.com ");

    // Then: the email goes without spaces and the message is shown
    expect(await screen.findByRole("status")).toHaveTextContent("Te hemos enviado un enlace");
    expect(send).toHaveBeenCalledWith("luis@furniro.com");
  });

  it("does not send an email with a wrong format", async () => {
    // Given: the form
    const send = vi.fn();
    render(<ForgotForm sendEmail={send} />);

    // When: someone writes "luis"
    sendEmail("luis");

    // Then: they see the message and nothing is sent
    expect(await screen.findByText("El email no tiene un formato válido")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("shows an error when the API fails", async () => {
    // Given: the API does not answer
    const send = vi.fn().mockRejectedValue({ status: 500 });
    render(<ForgotForm sendEmail={send} />);

    // When: someone sends their email
    sendEmail("luis@furniro.com");

    // Then: they see the error
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido enviar el email. Inténtalo más tarde",
    );
  });
});

describe("useResetPasswordForm", () => {
  it("sends the new password and shows the message of the API", async () => {
    // Given: the API changes the password
    const send = vi.fn().mockResolvedValue({ message: "Contraseña cambiada" });
    render(<ResetForm sendPassword={send} />);

    // When: someone writes the same valid password twice
    sendPasswords("NuevaClave1", "NuevaClave1");

    // Then: the password is sent and the message is shown
    expect(await screen.findByRole("status")).toHaveTextContent("Contraseña cambiada");
    expect(send).toHaveBeenCalledWith("NuevaClave1");
  });

  it("does not send a password shorter than 8 characters", async () => {
    // Given: the form
    const send = vi.fn();
    render(<ResetForm sendPassword={send} />);

    // When: someone writes "1234567" twice
    sendPasswords("1234567", "1234567");

    // Then: they see the message and nothing is sent
    expect(
      await screen.findByText("La contraseña debe tener al menos 8 caracteres"),
    ).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("does not send two passwords that do not match", async () => {
    // Given: the form
    const send = vi.fn();
    render(<ResetForm sendPassword={send} />);

    // When: someone writes two different passwords
    sendPasswords("NuevaClave1", "OtraClave1");

    // Then: they see the message and nothing is sent
    expect(await screen.findByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("shows the message of the API when the link is not valid", async () => {
    // Given: the API says the link has expired
    const send = vi
      .fn()
      .mockRejectedValue({ status: 400, data: { message: "El enlace ha caducado" } });
    render(<ResetForm sendPassword={send} />);

    // When: someone changes the password
    sendPasswords("NuevaClave1", "NuevaClave1");

    // Then: they see the message of the API
    expect(await screen.findByRole("alert")).toHaveTextContent("El enlace ha caducado");
  });

  it("asks to wait when there are too many attempts", async () => {
    // Given: the API answers 429 (too many attempts)
    const send = vi.fn().mockRejectedValue({ status: 429 });
    render(<ResetForm sendPassword={send} />);

    // When: someone changes the password
    sendPasswords("NuevaClave1", "NuevaClave1");

    // Then: they are asked to wait
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Demasiados intentos. Espera un minuto",
    );
  });

  it("shows a general message when the API error has no message", async () => {
    // Given: the API fails without a message
    const send = vi.fn().mockRejectedValue(new Error("network"));
    render(<ResetForm sendPassword={send} />);

    // When: someone changes the password
    sendPasswords("NuevaClave1", "NuevaClave1");

    // Then: they see a general message
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido cambiar la contraseña",
    );
  });
});
