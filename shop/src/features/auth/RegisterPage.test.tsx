import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { RegisterPage } from "./RegisterPage";
import { useRegisterMutation, useResendVerificationMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

// In the tests Google does not exist: the page sends an empty CAPTCHA token
vi.mock("./authApi", () => ({
  useRegisterMutation: vi.fn(),
  useResendVerificationMutation: vi.fn(),
}));

const mockRegister = vi.fn();
const mockResendVerification = vi.fn();

type FormValues = {
  name: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
};
const ana: FormValues = {
  name: "Ana",
  lastName: "López",
  email: "ana@mail.com",
  phone: "611223344",
  password: "Secreta123",
};

// By default "Confirmar contraseña" repeats the password and the terms box is ticked
function fillForm(
  values: Partial<FormValues> = {},
  { confirmPassword, acceptTerms = true }: { confirmPassword?: string; acceptTerms?: boolean } = {},
) {
  const data = { ...ana, ...values };
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: data.name } });
  fireEvent.change(screen.getByLabelText("Apellidos"), { target: { value: data.lastName } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: data.email } });
  fireEvent.change(screen.getByLabelText("Teléfono"), { target: { value: data.phone } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: data.password } });
  fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
    target: { value: confirmPassword ?? data.password },
  });
  if (acceptTerms) fireEvent.click(screen.getByRole("checkbox", { name: /Acepto los Términos/ }));
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

describe("RegisterPage", () => {
  beforeEach(() => {
    mockRegister.mockReset();
    mockResendVerification.mockReset();
    vi.mocked(useRegisterMutation).mockReturnValue([mockRegister, {}] as unknown as ReturnType<
      typeof useRegisterMutation
    >);
    vi.mocked(useResendVerificationMutation).mockReturnValue([
      mockResendVerification,
      {},
    ] as unknown as ReturnType<typeof useResendVerificationMutation>);
  });

  it("Escenario: Registro correcto", async () => {
    mockRegister.mockReturnValue({
      unwrap: () =>
        Promise.resolve({ message: "Te hemos enviado un email para confirmar tu cuenta" }),
    });
    renderWithProviders(<RegisterPage />, "/register");

    fillForm();

    expect(
      await screen.findByText("Te hemos enviado un email para confirmar tu cuenta"),
    ).toBeInTheDocument();
    const sent = mockRegister.mock.calls[0][0];
    expect(sent).toEqual({ ...ana, recaptchaToken: "" });
    expect(sent).not.toHaveProperty("role");
  });

  it("Escenario: Email ya registrado", async () => {
    mockRegister.mockReturnValue({
      unwrap: () =>
        Promise.reject({ status: 409, data: { message: "Ya existe una cuenta con este email" } }),
    });
    renderWithProviders(<RegisterPage />, "/register");

    fillForm({ email: "Ana@Mail.com" });

    expect(await screen.findByText("Ya existe una cuenta con este email")).toBeInTheDocument();
  });

  it("Escenario: Contraseña demasiado corta", async () => {
    renderWithProviders(<RegisterPage />, "/register");

    fillForm({ password: "1234567" });

    expect(
      await screen.findByText("La contraseña debe tener al menos 8 caracteres"),
    ).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("Escenario: Falta el teléfono", async () => {
    renderWithProviders(<RegisterPage />, "/register");

    fillForm({ phone: "" });

    expect(await screen.findByText("El teléfono es obligatorio")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("Escenario: Sin pasar el CAPTCHA", async () => {
    // Dado: Google no da por bueno el token y la API responde 400
    mockRegister.mockReturnValue({
      unwrap: () =>
        Promise.reject({ status: 400, data: { message: "Confirma que no eres un robot" } }),
    });
    renderWithProviders(<RegisterPage />, "/register");

    // Cuando: Ana envía el formulario
    fillForm();

    // Entonces: ve el mensaje de la API
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
  });

  it("Las contraseñas no coinciden", async () => {
    // Dado: la página de registro
    renderWithProviders(<RegisterPage />, "/register");

    // Cuando: Ana repite mal la contraseña
    fillForm({}, { confirmPassword: "Otra12345" });

    // Entonces: ve el aviso y no se llama a la API
    expect(await screen.findByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("Sin aceptar los términos y condiciones", async () => {
    // Dado: la página de registro
    renderWithProviders(<RegisterPage />, "/register");

    // Cuando: Ana no marca la casilla de los términos
    fillForm({}, { acceptTerms: false });

    // Entonces: ve el aviso y no se llama a la API
    expect(await screen.findByText("Debes aceptar los términos y condiciones")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  describe("Reenviar el email (FUR-26)", () => {
    const RESEND_MESSAGE = "Si la cuenta está pendiente, te enviaremos un enlace nuevo";

    beforeEach(() => {
      mockRegister.mockReturnValue({
        unwrap: () =>
          Promise.resolve({ message: "Te hemos enviado un email para confirmar tu cuenta" }),
      });
      mockResendVerification.mockReturnValue({
        unwrap: () => Promise.resolve({ message: RESEND_MESSAGE }),
      });
    });

    it("Se registra y pide que le reenviemos el email", async () => {
      // Dado: Ana se acaba de registrar
      renderWithProviders(<RegisterPage />, "/register");
      fillForm();

      // Cuando: pulsa «Reenviar email»
      fireEvent.click(await screen.findByRole("button", { name: "Reenviar email" }));

      // Entonces: se pide el reenvío con su email y ve el mensaje
      expect(await screen.findByText(RESEND_MESSAGE)).toBeInTheDocument();
      expect(mockResendVerification).toHaveBeenCalledWith({ email: "ana@mail.com" });
    });

    it("Solo se puede reenviar el email 5 veces", async () => {
      // Dado: Ana se acaba de registrar
      renderWithProviders(<RegisterPage />, "/register");
      fillForm();
      const resendButton = await screen.findByRole("button", { name: "Reenviar email" });

      // Cuando: pulsa «Reenviar email» 5 veces
      for (let i = 0; i < 5; i++) {
        fireEvent.click(resendButton);
        await waitFor(() => expect(mockResendVerification).toHaveBeenCalledTimes(i + 1));
      }

      // Entonces: el botón se desactiva y no se pide un sexto reenvío
      await waitFor(() => expect(resendButton).toBeDisabled());
      fireEvent.click(resendButton);
      expect(mockResendVerification).toHaveBeenCalledTimes(5);
    });
  });
});
