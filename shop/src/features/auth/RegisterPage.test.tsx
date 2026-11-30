import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { RegisterPage } from "./RegisterPage";
import { useRegisterMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({ useRegisterMutation: vi.fn() }));

vi.mock("./Recaptcha", () => ({
  Recaptcha: ({ onChange }: { onChange: (token: string | null) => void }) => (
    <button type="button" onClick={() => onChange("test-token")}>
      No soy un robot
    </button>
  ),
}));

const mockRegister = vi.fn();

type FormValues = { name: string; lastName: string; email: string; phone: string; password: string };
const ana: FormValues = {
  name: "Ana",
  lastName: "López",
  email: "ana@mail.com",
  phone: "611223344",
  password: "Secreta123",
};

function fillForm(values: Partial<FormValues> = {}, { captcha = true } = {}) {
  const data = { ...ana, ...values };
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: data.name } });
  fireEvent.change(screen.getByLabelText("Apellidos"), { target: { value: data.lastName } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: data.email } });
  fireEvent.change(screen.getByLabelText("Teléfono"), { target: { value: data.phone } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: data.password } });
  if (captcha) fireEvent.click(screen.getByRole("button", { name: "No soy un robot" }));
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

describe("RegisterPage", () => {
  beforeEach(() => {
    mockRegister.mockReset();
    vi.mocked(useRegisterMutation).mockReturnValue(
      [mockRegister, {}] as unknown as ReturnType<typeof useRegisterMutation>,
    );
  });

  it("Escenario: Registro correcto", async () => {
    mockRegister.mockReturnValue({
      unwrap: () => Promise.resolve({ message: "Te hemos enviado un email para confirmar tu cuenta" }),
    });
    renderWithProviders(<RegisterPage />, "/register");

    fillForm();

    expect(
      await screen.findByText("Te hemos enviado un email para confirmar tu cuenta"),
    ).toBeInTheDocument();
    const sent = mockRegister.mock.calls[0][0];
    expect(sent).toEqual({ ...ana, recaptchaToken: "test-token" });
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
    renderWithProviders(<RegisterPage />, "/register");

    fillForm({}, { captcha: false });

    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });
});