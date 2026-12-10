import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { ResetPasswordPage } from "./ResetPasswordPage";
import { useResetPasswordMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({ useResetPasswordMutation: vi.fn() }));

const mockResetPassword = vi.fn();

describe("Recover password in the backoffice: choose the new password", () => {
  beforeEach(() => {
    mockResetPassword.mockReset();
    vi.mocked(useResetPasswordMutation).mockReturnValue([
      mockResetPassword,
      {},
    ] as unknown as ReturnType<typeof useResetPasswordMutation>);
  });

  it("Scenario: Choose the new password", async () => {
    // Given: Luis has opened the link of the email
    mockResetPassword.mockReturnValue({
      unwrap: () => Promise.resolve({ message: "Contraseña cambiada. Ya puedes iniciar sesión" }),
    });
    renderWithProviders(<ResetPasswordPage />, "/reset-password?token=abc");

    // When: he writes a valid new password twice
    fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
      target: { value: "NuevaClave1" },
    });
    fireEvent.change(screen.getByLabelText("Repite la contraseña"), {
      target: { value: "NuevaClave1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));

    // Then: the password is changed and he can go to the login to enter with it
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Contraseña cambiada. Ya puedes iniciar sesión",
    );
    expect(mockResetPassword).toHaveBeenCalledWith({ token: "abc", password: "NuevaClave1" });
    expect(screen.getByRole("link", { name: "Ir a iniciar sesión" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
