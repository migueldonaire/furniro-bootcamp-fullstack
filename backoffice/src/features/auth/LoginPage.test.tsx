import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginPage } from "./LoginPage";
import { useGetMeQuery, useLazyGetMeQuery, useLoginMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Route, Routes } from "react-router";
import { ProtectedRoute } from "./ProtectedRoute";

vi.mock("./authApi", () => ({
  useLoginMutation: vi.fn(),
  useLazyGetMeQuery: vi.fn(),
  useGetMeQuery: vi.fn(),
  useLogoutMutation: () => [mockLogout],
}));

const mockLogout = vi.hoisted(() => vi.fn());

const mockLogin = vi.fn();
const mockGetMe = vi.fn();

function resolved<T>(value: T) {
  return { unwrap: () => Promise.resolve(value) };
}

function rejected(error: unknown) {
  return { unwrap: () => Promise.reject(error) };
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "luis@mail.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "Secret123" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("Iniciar sesión en el backoffice", () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockGetMe.mockReset();
    mockLogout.mockReset();
    mockLogout.mockResolvedValue({});
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as ReturnType<
      typeof useLoginMutation
    >);
    vi.mocked(useLazyGetMeQuery).mockReturnValue([mockGetMe, {}, {}] as unknown as ReturnType<
      typeof useLazyGetMeQuery
    >);
  });

  it("toggles the password visibility with the eye button", () => {
    renderWithProviders(<LoginPage />, "/login");
    const password = screen.getByLabelText("Contraseña");

    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(password).toHaveAttribute("type", "text");
  });

  it("FUR-31 has the link to recover the password", () => {
    // Given: Luis is on the login page
    renderWithProviders(<LoginPage />, "/login");

    // When: he looks for the link
    const link = screen.getByRole("link", { name: "¿Has olvidado tu contraseña?" });

    // Then: it takes him to the "forgot password" page
    expect(link).toHaveAttribute("href", "/forgot-password");
  });

  it("Escenario: Un administrador entra", async () => {
    mockLogin.mockReturnValue(resolved({ message: "Sesión iniciada" }));
    mockGetMe.mockReturnValue(resolved({ id: "a1", name: "Luis", role: "ADMIN" }));
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/products" element={<p>Listado de productos</p>} />
      </Routes>,
      "/login",
    );
    fillAndSubmit();
    expect(await screen.findByText("Listado de productos")).toBeInTheDocument();
    expect(store.getState().auth.isSignedIn).toBe(true);
  });

  it("Escenario: Una clienta no puede entrar", async () => {
    mockLogin.mockReturnValue(resolved({ message: "Sesión iniciada" }));
    mockGetMe.mockReturnValue(resolved({ id: "u1", name: "Ana", role: "CUSTOMER" }));
    const { store } = renderWithProviders(<LoginPage />, "/login");
    fillAndSubmit();
    expect(await screen.findByText("No tienes permiso para acceder")).toBeInTheDocument();
    expect(store.getState().auth.isSignedIn).toBe(false);
    expect(mockLogout).toHaveBeenCalled(); // the API deletes her cookies
  });

  it("Escenario: Credenciales incorrectas", async () => {
    mockLogin.mockReturnValue(
      rejected({ status: 401, data: { message: "Credenciales no válidas" } }),
    );
    renderWithProviders(<LoginPage />, "/login");
    fillAndSubmit();
    expect(await screen.findByText("Credenciales no válidas")).toBeInTheDocument();
    expect(mockGetMe).not.toHaveBeenCalled();
  });

  it("Escenario: Demasiados intentos", async () => {
    mockLogin.mockReturnValue(rejected({ status: 429 }));
    renderWithProviders(<LoginPage />, "/login");
    fillAndSubmit();
    expect(await screen.findByText("Demasiados intentos. Espera un minuto")).toBeInTheDocument();
    expect(mockGetMe).not.toHaveBeenCalled();
  });

  it("Scenario: After login goes back to the page it came from", async () => {
    // Given: nobody has logged in, and Luis (ADMIN) will log in correctly
    const luis = { id: "a1", name: "Luis", role: "ADMIN" };
    mockLogin.mockReturnValue(resolved({ message: "Sesión iniciada" }));
    mockGetMe.mockReturnValue(resolved(luis));
    // /auth/me answers 401 until the login has set the cookies
    let hasCookie = false;
    mockLogin.mockImplementation(() => {
      hasCookie = true;
      return resolved({ message: "Sesión iniciada" });
    });
    vi.mocked(useGetMeQuery).mockImplementation(
      () =>
        (hasCookie ? { data: luis } : { isError: true }) as unknown as ReturnType<
          typeof useGetMeQuery
        >,
    );

    // When: he opens the orders page, is sent to the login and logs in
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/products" element={<p>Listado de productos</p>} />
        <Route element={<ProtectedRoute role="ADMIN" />}>
          <Route path="/orders" element={<p>Listado de pedidos</p>} />
        </Route>
      </Routes>,
      "/orders",
    );
    fillAndSubmit();

    // Then: he goes back to the orders page, not to the products page
    expect(await screen.findByText("Listado de pedidos")).toBeInTheDocument();
    expect(screen.queryByText("Listado de productos")).not.toBeInTheDocument();
  });
});

// Fake Google: it never loads the real script and always gives the same token
function fakeGoogleApproves() {
  let sendToken: (token: string) => void = () => {};
  window.grecaptcha = {
    ready: (callback) => callback(),
    render: (_box, params) => {
      sendToken = params.callback ?? (() => {});
      return 0;
    },
    execute: () => sendToken("fake-captcha-token"),
    reset: vi.fn(),
  };
}

// Fake Google that cannot validate the CAPTCHA: it calls the "error-callback"
function fakeGoogleWithError() {
  let onError: () => void = () => {};
  window.grecaptcha = {
    ready: (callback) => callback(),
    render: (_box, params) => {
      onError = params["error-callback"] ?? (() => {});
      return 0;
    },
    execute: () => onError(),
    reset: vi.fn(),
  };
}

// Fake Google that never answers
function fakeGoogleThatNeverAnswers() {
  window.grecaptcha = {
    ready: (callback) => callback(),
    render: () => 0,
    execute: () => {},
    reset: vi.fn(),
  };
}

describe("FUR-151 CAPTCHA in the backoffice login", () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockGetMe.mockReset();
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as ReturnType<
      typeof useLoginMutation
    >);
    vi.mocked(useLazyGetMeQuery).mockReturnValue([mockGetMe, {}, {}] as unknown as ReturnType<
      typeof useLazyGetMeQuery
    >);
  });

  afterEach(() => {
    delete window.grecaptcha; // the next test starts without Google
  });

  it("Scenario: Admin logs in with the CAPTCHA", async () => {
    // Given: Google approves the CAPTCHA and Luis is an admin
    fakeGoogleApproves();
    mockLogin.mockReturnValue(resolved({ message: "Sesión iniciada" }));
    mockGetMe.mockReturnValue(resolved({ id: "a1", name: "Luis", role: "ADMIN" }));
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/products" element={<p>Listado de productos</p>} />
      </Routes>,
      "/login",
    );

    // When: Luis logs in with his email and password
    fillAndSubmit();

    // Then: the API gets the CAPTCHA token and Luis enters the backoffice
    expect(await screen.findByText("Listado de productos")).toBeInTheDocument();
    expect(mockLogin).toHaveBeenCalledWith({
      email: "luis@mail.com",
      password: "Secret123",
      captchaToken: "fake-captcha-token",
    });
  });

  it("Scenario: Fake CAPTCHA token", async () => {
    // Given: the API says the CAPTCHA token is not valid
    fakeGoogleApproves();
    mockLogin.mockReturnValue(
      rejected({ status: 400, data: { message: "Confirma que no eres un robot" } }),
    );
    renderWithProviders(<LoginPage />, "/login");

    // When: someone logs in
    fillAndSubmit();

    // Then: the backoffice shows the message of the API and the token is reset
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(window.grecaptcha?.reset).toHaveBeenCalled();
  });

  it("Scenario: Tests do not depend on Google", async () => {
    // Given: the Google script is not loaded (there is no window.grecaptcha)
    mockLogin.mockReturnValue(resolved({ message: "Sesión iniciada" }));
    mockGetMe.mockReturnValue(resolved({ id: "a1", name: "Luis", role: "ADMIN" }));
    renderWithProviders(<LoginPage />, "/login");

    // When: Luis logs in
    fillAndSubmit();

    // Then: the login still works, with an empty token
    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({
        email: "luis@mail.com",
        password: "Secret123",
        captchaToken: "",
      }),
    );
  });
});

describe("FUR-189 The CAPTCHA does not hang in the backoffice login", () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockGetMe.mockReset();
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as ReturnType<
      typeof useLoginMutation
    >);
    vi.mocked(useLazyGetMeQuery).mockReturnValue([mockGetMe, {}, {}] as unknown as ReturnType<
      typeof useLazyGetMeQuery
    >);
    // With an empty token the API answers 400 «Confirma que no eres un robot»
    mockLogin.mockReturnValue(
      rejected({ status: 400, data: { message: "Confirma que no eres un robot" } }),
    );
  });

  afterEach(() => {
    delete window.grecaptcha;
    vi.useRealTimers();
  });

  it("Scenario: Google cannot validate the CAPTCHA", async () => {
    // Given: Google cannot validate the CAPTCHA
    fakeGoogleWithError();
    renderWithProviders(<LoginPage />, "/login");

    // When: Luis presses «Entrar»
    fillAndSubmit();

    // Then: the login goes on with an empty token, he sees a message and can try again
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(mockLogin).toHaveBeenCalledWith(expect.objectContaining({ captchaToken: "" }));
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });

  it("Scenario: Google takes too long to answer", async () => {
    // Given: Google never answers
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fakeGoogleThatNeverAnswers();
    renderWithProviders(<LoginPage />, "/login");

    // When: Luis presses «Entrar» and 10 seconds go by
    fillAndSubmit();
    await vi.advanceTimersByTimeAsync(10000);

    // Then: he sees the same message and the button is active again
    expect(await screen.findByText("Confirma que no eres un robot")).toBeInTheDocument();
    expect(mockLogin).toHaveBeenCalledWith(expect.objectContaining({ captchaToken: "" }));
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });
});

describe("FUR-179 Expired session notice", () => {
  beforeEach(() => {
    vi.mocked(useLoginMutation).mockReturnValue([mockLogin, {}] as unknown as ReturnType<
      typeof useLoginMutation
    >);
    vi.mocked(useLazyGetMeQuery).mockReturnValue([mockGetMe, {}, {}] as unknown as ReturnType<
      typeof useLazyGetMeQuery
    >);
  });

  it("shows the notice after sessionExpired", () => {
    renderWithProviders(<LoginPage />, "/login", {
      auth: { isSignedIn: false, sessionExpired: true },
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Tu sesión ha caducado. Vuelve a iniciar sesión.",
    );
  });

  it("does not show the notice on a normal visit", () => {
    renderWithProviders(<LoginPage />, "/login");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
