import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useLoginMutation } from "./authApi";
import { loggedIn } from "./authSlice";
import truckIcon from "../../assets/icons/truck.svg";
import heartIcon from "../../assets/icons/heart.svg";
import boxIcon from "../../assets/icons/box.svg";
import styles from "./LoginPage.module.css";

const loginSchema = z.object({
  // First removes the spaces around the email, then checks it
  email: z.string().trim().pipe(z.email("El email no tiene un formato válido")),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

type LoginFormData = z.infer<typeof loginSchema>;

const CAPTCHA_MESSAGE = "Confirma que no eres un robot";

// How long we wait for Google before giving up (10 seconds)
const CAPTCHA_TIMEOUT_MS = 10000;

// Turns the API error into the message the user sees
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
  const [login] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const sessionExpired = useAppSelector((state) => state.auth.sessionExpired);
  const resolveTokenRef = useRef<(token: string) => void>(() => {});

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    window.grecaptcha?.ready(() => {
      const box = document.getElementById("recaptcha");
      if (box && box.childElementCount === 0) {
        window.grecaptcha?.render(box, {
          sitekey: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
          size: "invisible",
          callback: (token) => resolveTokenRef.current(token),
          // If Google fails, the token is empty and the page shows CAPTCHA_MESSAGE
          "error-callback": () => resolveTokenRef.current(""),
          "expired-callback": () => resolveTokenRef.current(""),
        });
      }
    });
  }, []);

  function getRecaptchaToken(): Promise<string> {
    if (!window.grecaptcha) return Promise.resolve("");
    return new Promise((resolve) => {
      resolveTokenRef.current = resolve;
      // If Google does not answer in time, we go on with an empty token
      setTimeout(() => resolve(""), CAPTCHA_TIMEOUT_MS);
      window.grecaptcha?.execute();
    });
  }

  const onSubmit = async ({ email, password }: LoginFormData) => {
    const captchaToken = await getRecaptchaToken();
    if (!captchaToken) {
      setError("root", { message: CAPTCHA_MESSAGE });
      return;
    }
    try {
      await login({ email, password, captchaToken }).unwrap(); // the API sets the cookies
      dispatch(loggedIn());
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError("root", { message: getLoginErrorMessage(err) });
    } finally {
      window.grecaptcha?.reset();
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.side}>
        <span className={styles.line} />
        <h2 className={styles.sideTitle}>Bienvenido de nuevo</h2>
        <p className={styles.sideIntro}>
          Inicia sesión para seguir descubriendo nuestra colección de muebles modernos y decoración
          para tu hogar.
        </p>

        <ul className={styles.benefits}>
          <li>
            <span className={styles.icon}>
              <img src={truckIcon} alt="" />
            </span>
            <div>
              <strong>Compra rápida y sencilla</strong>
              <span>Guarda tus datos para comprar más rápido.</span>
            </div>
          </li>
          <li>
            <span className={styles.icon}>
              <img src={heartIcon} alt="" />
            </span>
            <div>
              <strong>Experiencia personalizada</strong>
              <span>Consulta tus pedidos, direcciones y preferencias.</span>
            </div>
          </li>
          <li>
            <span className={styles.icon}>
              <img src={boxIcon} alt="" />
            </span>
            <div>
              <strong>Ofertas exclusivas</strong>
              <span>Sé la primera persona en conocer novedades y promociones.</span>
            </div>
          </li>
        </ul>
      </div>

      <div className={styles.panel}>
        <h1>Inicia sesión en tu cuenta</h1>
        <p className={styles.subtitle}>
          ¡Hola de nuevo! Introduce tus datos para acceder a tu cuenta.
        </p>

        {sessionExpired && (
          <p role="status" className={styles.error}>
            Tu sesión ha caducado. Vuelve a iniciar sesión.
          </p>
        )}

        <form
          className={styles.form}
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          noValidate
        >
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="tu@ejemplo.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email && <p className={styles.error}>{errors.email.message}</p>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="Escribe tu contraseña"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password && <p className={styles.error}>{errors.password.message}</p>}
            <Link to="/forgot-password" className={styles.forgot}>
              ¿Has olvidado tu contraseña?
            </Link>
          </div>

          <div id="recaptcha" />

          {errors.root && (
            <p role="alert" className={styles.error}>
              {errors.root.message}
            </p>
          )}

          <button type="submit" className={styles.submit} disabled={isSubmitting}>
            Entrar
          </button>
        </form>

        <p className={styles.register}>
          ¿No tienes cuenta? <Link to="/register">Crea una</Link>
        </p>
      </div>
    </section>
  );
}
