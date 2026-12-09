import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { VerifyEmailPage } from "./VerifyEmailPage";
import { useResendVerificationMutation, useVerifyEmailMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({
  useVerifyEmailMutation: vi.fn(),
  useResendVerificationMutation: vi.fn(),
}));

const mockVerifyEmail = vi.fn();
const mockResendVerification = vi.fn();

function apiAnswers(message: string) {
  mockVerifyEmail.mockReturnValue({ unwrap: () => Promise.resolve({ message }) });
}

function apiFails(message: string) {
  mockVerifyEmail.mockReturnValue({
    unwrap: () => Promise.reject({ status: 400, data: { message } }),
  });
}

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    mockVerifyEmail.mockReset();
    mockResendVerification.mockReset();
    vi.mocked(useVerifyEmailMutation).mockReturnValue([
      mockVerifyEmail,
      {},
    ] as unknown as ReturnType<typeof useVerifyEmailMutation>);
    vi.mocked(useResendVerificationMutation).mockReturnValue([
      mockResendVerification,
      {},
    ] as unknown as ReturnType<typeof useResendVerificationMutation>);
  });

  it("Escenario: Enlace correcto", async () => {
    apiAnswers("Cuenta activada. Ya puedes iniciar sesión");

    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    expect(
      await screen.findByText("Cuenta activada. Ya puedes iniciar sesión"),
    ).toBeInTheDocument();
    expect(mockVerifyEmail).toHaveBeenCalledWith({ token: "ana-token" });
  });

  it("Escenario: Enlace caducado", async () => {
    apiFails("El enlace ha caducado");
    mockResendVerification.mockReturnValue({
      unwrap: () =>
        Promise.resolve({ message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo" }),
    });

    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    expect(await screen.findByText("El enlace ha caducado")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@mail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar otro enlace" }));
    expect(
      await screen.findByText("Si la cuenta está pendiente, te enviaremos un enlace nuevo"),
    ).toBeInTheDocument();
    expect(mockResendVerification).toHaveBeenCalledWith({ email: "ana@mail.com" });
  });

  it("Escenario: Enlace ya usado", async () => {
    apiFails("Este enlace ya se ha usado");

    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    expect(await screen.findByText("Este enlace ya se ha usado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar otro enlace" })).not.toBeInTheDocument();
  });

  it("Escenario: Enlace inventado", async () => {
    apiFails("El enlace no es válido");

    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=1234");

    expect(await screen.findByText("El enlace no es válido")).toBeInTheDocument();
  });
});
