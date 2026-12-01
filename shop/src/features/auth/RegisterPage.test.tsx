import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { RegisterPage } from "./RegisterPage";
import { useRegisterMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

// In the tests Google does not exist: the page sends an empty CAPTCHA token
vi.mock("./authApi", () => ({ useRegisterMutation: vi.fn() }));

const mockRegister = vi.fn();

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
    vi.mocked(useRegisterMutation).mockReturnValue([mockRegister, {}] as unknown as ReturnType<
      typeof useRegisterMutation
    >);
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
});
