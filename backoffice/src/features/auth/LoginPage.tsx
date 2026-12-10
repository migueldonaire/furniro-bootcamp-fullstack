import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useLazyGetMeQuery, useLoginMutation, useLogoutMutation } from "./authApi";
import { loggedIn, loggedOut } from "./authSlice";
import styles from "./LoginPage.module.css";

const loginSchema = z.object({
  email: z.email("El email no tiene un formato válido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

type LoginFormData = z.infer<typeof loginSchema>;

// How long we wait for Google before giving up (10 seconds)
const CAPTCHA_TIMEOUT_MS = 10000;

function getLoginErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "status" in err) {
    if (err.status === 429) {
      return "Demasiados intentos. Espera un minuto";
    }
    if (
      "data" in err &&
      typeof err.data === "object" &&
      err.data !== null &&
      "message" in err.data &&
      typeof err.data.message === "string"
    ) {
      return err.data.message;
    }
  }
  return "Credenciales no válidas";
}

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [login] = useLoginMutation();
  const [getMe] = useLazyGetMeQuery();
  const [logout] = useLogoutMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionExpired = useAppSelector((state) => state.auth.sessionExpired);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Keeps the function that receives the token when Google answers
  const resolveTokenRef = useRef<(token: string) => void>(() => {});

  // Prepares the invisible CAPTCHA (Google only shows its badge)
  useEffect(() => {
    window.grecaptcha?.ready(() => {
      const box = document.getElementById("recaptcha");
      // StrictMode runs this twice in development: render only once
      if (box && box.childElementCount === 0) {
        window.grecaptcha?.render(box, {
          sitekey: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
          size: "invisible",
          callback: (token) => resolveTokenRef.current(token),
          // If Google fails, we go on with an empty token (the API shows the message)
          "error-callback": () => resolveTokenRef.current(""),
          "expired-callback": () => resolveTokenRef.current(""),
        });
      }
    });
  }, []);

  // Asks Google for a token and waits until it arrives
  function getRecaptchaToken(): Promise<string> {
    if (!window.grecaptcha) return Promise.resolve(""); // in the tests
    return new Promise((resolve) => {
      resolveTokenRef.current = resolve;
      // If Google does not answer in time, we go on with an empty token
      setTimeout(() => resolve(""), CAPTCHA_TIMEOUT_MS);
      window.grecaptcha?.execute();
    });
  }

  const onSubmit = async ({ email, password }: LoginFormData) => {
    const captchaToken = await getRecaptchaToken();
    try {
      await login({ email, password, captchaToken }).unwrap(); // the API sets the cookies

      dispatch(loggedIn());

      const me = await getMe().unwrap();

      if (me.role !== "ADMIN") {
        await logout(); // the API deletes the cookies of this customer
        dispatch(loggedOut());
        dispatch(api.util.resetApiState());
        setError("root", { message: "No tienes permiso para acceder" });
        return;
      }

      // Back to the page that ProtectedRoute saved in state.from, or to the products
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? "/products");
    } catch (err: unknown) {
      setError("root", { message: getLoginErrorMessage(err) });
    } finally {
      window.grecaptcha?.reset(); // a token works only once
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.imagePanel}>
        <span className={styles.accent} aria-hidden="true" />
        <p className={styles.brand}>BackOffice</p>
      </div>

      <div className={styles.formPanel}>
        <h1 className={styles.title}>Iniciar sesión</h1>
        <p className={styles.subtitle}>Introduce tus datos para acceder al panel.</p>

        {sessionExpired && (
          <p role="status" className={styles.error}>
            Tu sesión ha caducado. Vuelve a iniciar sesión.
          </p>
        )}

        {/* Arrow function: handleSubmit runs on submit, not while React draws */}
        <form
          className={styles.form}
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          noValidate
        >
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              className={styles.input}
              aria-invalid={errors.email ? "true" : "false"}
              {...register("email")}
            />
            {errors.email && <p className={styles.error}>{errors.email.message}</p>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Contraseña
            </label>
            <div className={styles.passwordWrapper}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Introduce tu contraseña"
                className={styles.input}
                aria-invalid={errors.password ? "true" : "false"}
                {...register("password")}
              />
              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            {errors.password && <p className={styles.error}>{errors.password.message}</p>}
            <Link to="/forgot-password" className={styles.link}>
              ¿Has olvidado tu contraseña?
            </Link>
          </div>

          {/* Invisible: Google puts its badge at the bottom right */}
          <div id="recaptcha" />

          {errors.root && (
            <p className={styles.error} role="alert">
              {errors.root.message}
            </p>
          )}

          <button type="submit" className={styles.submit} disabled={isSubmitting}>
            Entrar
          </button>
        </form>
      </div>
    </section>
  );
}

function EyeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}
