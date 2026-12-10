import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { LoginPage } from "./LoginPage";
import { useLoginMutation } from "./authApi";
import { makeStore } from "../../app/store";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({
  useLoginMutation: vi.fn(),
}));

type LoginMutationResult = ReturnType<typeof useLoginMutation>;

function fakeGoogle(): Grecaptcha {
  let onToken: (token: string) => void = () => {};
  return {
    ready: (callback) => callback(),
    render: (_box, params) => {
      onToken = params.callback ?? (() => {});
      return 0;
    },
    execute: () => onToken("captcha-token"),
    reset: () => {},
  };
}

// Fake Google that cannot validate the CAPTCHA: it calls the "error-callback"
function fakeGoogleWithError(): Grecaptcha {
  let onError: () => void = () => {};
  return {
    ready: (callback) => callback(),
    render: (_box, params) => {
      onError = params["error-callback"] ?? (() => {});
      return 0;
    },
    execute: () => onError(),
    reset: () => {},
  };
}

// Fake Google that never answers
function fakeGoogleThatNeverAnswers(): Grecaptcha {
  return {
    ready: (callback) => callback(),
    render: () => 0,
    execute: () => {},
    reset: () => {},
  };
}

function fillForm({ email = "ana@mail.com" } = {}) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "Secreta123" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

function renderLoginWithRoutes(from?: string) {
  const store = makeStore();
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: "/login", state: from ? { from } : null }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Página de inicio</p>} />
          <Route path="/my-orders" element={<p>Página de mis pedidos</p>} />
          <Route path="/register" element={<p>Página de registro</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store };
}

describe("Iniciar sesión en la tienda", () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    mockLogin.mockReset();
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as LoginMutationResult);
    window.grecaptcha = fakeGoogle();
  });

  afterEach(() => {
    delete window.grecaptcha;
  });

  it("Escenario: Login con el CAPTCHA marcado", async () => {
    mockLogin.mockReturnValue({ unwrap: () => Promise.resolve({ message: "Sesión iniciada" }) });
    const { store } = renderWithProviders(<LoginPage />, "/login");

    fillForm();

    await waitFor(() => expect(store.getState().auth.isSignedIn).toBe(true));
    expect(mockLogin).toHaveBeenCalledWith({
      email: "ana@mail.com",
      password: "Secreta123",
      captchaToken: "captcha-token",
    });
  });

  it("Escenario: Sin marcar el CAPTCHA", async () => {
    delete window.grecaptcha;
    renderWithProviders(<LoginPage />, "/login");

    fillForm();

    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("Escenario: Después del login vuelve a donde iba", async () => {
    mockLogin.mockReturnValue({ unwrap: () => Promise.resolve({ message: "Sesión iniciada" }) });
    renderLoginWithRoutes("/my-orders");

    fillForm();

    expect(await screen.findByText("Página de mis pedidos")).toBeInTheDocument();
  });

  it("without a previous page, goes to the home page after the login", async () => {
    mockLogin.mockReturnValue({ unwrap: () => Promise.resolve({ message: "Sesión iniciada" }) });
    renderLoginWithRoutes();

    fillForm();

    expect(await screen.findByText("Página de inicio")).toBeInTheDocument();
  });

  it("Escenario: Ir a crear una cuenta", () => {
    renderLoginWithRoutes();

    fireEvent.click(screen.getByRole("link", { name: "Crea una" }));

    expect(screen.getByText("Página de registro")).toBeInTheDocument();
  });

  it("Escenario: Contraseña incorrecta o email que no existe", async () => {
    mockLogin.mockReturnValue({
      unwrap: () => Promise.reject({ status: 401, data: { message: "Credenciales no válidas" } }),
    });
    renderWithProviders(<LoginPage />, "/login");

    fillForm();

    expect(await screen.findByText("Credenciales no válidas")).toBeInTheDocument();
  });

  it("Escenario: Demasiados intentos", async () => {
    mockLogin.mockReturnValue({ unwrap: () => Promise.reject({ status: 429 }) });
    renderWithProviders(<LoginPage />, "/login");

    fillForm();

    expect(await screen.findByText("Demasiados intentos. Espera un minuto")).toBeInTheDocument();
  });
});

describe("FUR-189 The CAPTCHA does not hang in the shop login", () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    mockLogin.mockReset();
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as LoginMutationResult);
  });

  afterEach(() => {
    delete window.grecaptcha;
    vi.useRealTimers();
  });

  it("Scenario: Google cannot validate the CAPTCHA", async () => {
    // Given: Google cannot validate the CAPTCHA
    window.grecaptcha = fakeGoogleWithError();
    renderWithProviders(<LoginPage />, "/login");

    // When: Ana presses «Entrar»
    fillForm();

    // Then: she sees an error message and can try again
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("Scenario: Google takes too long to answer", async () => {
    // Given: Google never answers
    vi.useFakeTimers({ shouldAdvanceTime: true });
    window.grecaptcha = fakeGoogleThatNeverAnswers();
    renderWithProviders(<LoginPage />, "/login");

    // When: Ana presses «Entrar» and 10 seconds go by
    fillForm();
    await vi.advanceTimersByTimeAsync(10000);

    // Then: she sees the same message and the button is active again
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("shows the expired session notice after sessionExpired", () => {
    const store = makeStore({ auth: { isSignedIn: false, sessionExpired: true } });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <LoginPage />
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Tu sesión ha caducado. Vuelve a iniciar sesión.",
    );
  });

  it("does not show the expired session notice on a normal visit", () => {
    renderWithProviders(<LoginPage />, "/login");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
