import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { ResetPasswordPage } from "./ResetPasswordPage";
import { useResetPasswordMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({ useResetPasswordMutation: vi.fn() }));

const mockResetPassword = vi.fn();

// Ana writes the same password twice and sends the form
function sendNewPassword(password: string) {
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Repite la contraseña"), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
}

// The API answers with an error, like RTK Query does
function apiAnswersError(message: string) {
  mockResetPassword.mockReturnValue({
    unwrap: () => Promise.reject({ status: 400, data: { message } }),
  });
}

describe("Recover password in the shop: choose the new password", () => {
  beforeEach(() => {
    mockResetPassword.mockReset();
    vi.mocked(useResetPasswordMutation).mockReturnValue([
      mockResetPassword,
      {},
    ] as unknown as ReturnType<typeof useResetPasswordMutation>);
  });

  it("Scenario: Choose the new password", async () => {
    // Given: Ana has opened the link of the email
    mockResetPassword.mockReturnValue({
      unwrap: () => Promise.resolve({ message: "Contraseña cambiada. Ya puedes iniciar sesión" }),
    });
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=abc");

    // When: she writes "NuevaClave1" twice
    sendNewPassword("NuevaClave1");

    // Then: she sees the message, and the token of the link goes to the API
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Contraseña cambiada. Ya puedes iniciar sesión",
    );
    expect(mockResetPassword).toHaveBeenCalledWith({ token: "abc", password: "NuevaClave1" });
  });

  it("Scenario: Expired link", async () => {
    // Given: the link was sent 31 minutes ago
    apiAnswersError("El enlace ha caducado");
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=old");

    // When: Ana uses it
    sendNewPassword("NuevaClave1");

    // Then: she sees «El enlace ha caducado»
    expect(await screen.findByRole("alert")).toHaveTextContent("El enlace ha caducado");
  });

  it("Scenario: Link already used", async () => {
    // Given: Ana already changed her password with that link
    apiAnswersError("Este enlace ya se ha usado");
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=used");

    // When: she uses it again
    sendNewPassword("NuevaClave1");

    // Then: she sees «Este enlace ya se ha usado»
    expect(await screen.findByRole("alert")).toHaveTextContent("Este enlace ya se ha usado");
  });

  it("Scenario: New password too short", async () => {
    // Given: Ana has opened the link of the email
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=abc");

    // When: she writes "1234567" as the new password
    sendNewPassword("1234567");

    // Then: she sees the message and nothing is sent to the API
    expect(
      await screen.findByText("La contraseña debe tener al menos 8 caracteres"),
    ).toBeInTheDocument();
    expect(mockResetPassword).not.toHaveBeenCalled();
  });

  it("passwords that do not match", async () => {
    // Given: Ana has opened the link of the email
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=abc");

    // When: she writes two different passwords
    fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
      target: { value: "NuevaClave1" },
    });
    fireEvent.change(screen.getByLabelText("Repite la contraseña"), {
      target: { value: "OtraClave1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));

    // Then: she sees «Las contraseñas no coinciden» and nothing is sent
    expect(await screen.findByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(mockResetPassword).not.toHaveBeenCalled();
  });
});
