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

describe("FUR-26 Activate the account", () => {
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

  it("Scenario: Valid link", async () => {
    // Dado: Ana se ha registrado y su cuenta está PENDIENTE
    apiAnswers("Cuenta activada. Ya puedes iniciar sesión");

    // Cuando: abre el enlace del email
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    // Entonces: se manda su token a la API y ve el mensaje
    expect(
      await screen.findByText("Cuenta activada. Ya puedes iniciar sesión"),
    ).toBeInTheDocument();
    expect(mockVerifyEmail).toHaveBeenCalledWith({ token: "ana-token" });
  });

  it("Scenario: Expired link", async () => {
    // Dado: el enlace de Ana se envió hace 25 horas
    apiFails("El enlace ha caducado");
    mockResendVerification.mockReturnValue({
      unwrap: () =>
        Promise.resolve({ message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo" }),
    });

    // Cuando: lo abre
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    // Entonces: ve el mensaje «El enlace ha caducado»
    expect(await screen.findByText("El enlace ha caducado")).toBeInTheDocument();

    // Y puede pedir que le enviemos otro
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@mail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar otro enlace" }));
    expect(
      await screen.findByText("Si la cuenta está pendiente, te enviaremos un enlace nuevo"),
    ).toBeInTheDocument();
    expect(mockResendVerification).toHaveBeenCalledWith({ email: "ana@mail.com" });
  });

  it("Asking for a new link with an invalid email", async () => {
    // Dado: el enlace de Ana ha caducado
    apiFails("El enlace ha caducado");
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");
    await screen.findByText("El enlace ha caducado");

    // Cuando: pide otro enlace sin escribir bien su email
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar otro enlace" }));

    // Entonces: ve «El email no es válido» y no se llama a la API
    expect(await screen.findByText("El email no es válido")).toBeInTheDocument();
    expect(mockResendVerification).not.toHaveBeenCalled();
  });

  it("Resending the link fails and can be tried again", async () => {
    // Dado: el enlace de Ana ha caducado y la API no puede reenviar el email
    apiFails("El enlace ha caducado");
    mockResendVerification.mockReturnValue({
      unwrap: () => Promise.reject({ status: 500, data: { message: "Internal server error" } }),
    });
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");
    await screen.findByText("El enlace ha caducado");

    // Cuando: pide otro enlace
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@mail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar otro enlace" }));

    // Entonces: ve «No se ha podido reenviar el email» y puede volver a intentarlo
    expect(await screen.findByText("No se ha podido reenviar el email")).toBeInTheDocument();
    expect(screen.getByText("El enlace ha caducado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar otro enlace" })).toBeEnabled();
  });

  it("Scenario: Link already used", async () => {
    // Dado: Ana ya activó su cuenta con ese enlace
    apiFails("Este enlace ya se ha usado");

    // Cuando: lo vuelve a abrir
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=ana-token");

    // Entonces: ve el mensaje «Este enlace ya se ha usado»
    expect(await screen.findByText("Este enlace ya se ha usado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar otro enlace" })).not.toBeInTheDocument();
  });

  it("Scenario: Made-up link", async () => {
    // Dado: el token no existe
    apiFails("El enlace no es válido");

    // Cuando: alguien abre /verify-email?token=1234
    renderWithProviders(<VerifyEmailPage />, "/verify-email?token=1234");

    // Entonces: ve el mensaje «El enlace no es válido»
    expect(await screen.findByText("El enlace no es válido")).toBeInTheDocument();
  });
});
