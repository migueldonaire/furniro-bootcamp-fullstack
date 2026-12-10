import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRegisterMutation, useResendVerificationMutation } from "./authApi";
import eyeIcon from "../../assets/icons/eye.svg";
import truckIcon from "../../assets/icons/truck.svg";
import heartIcon from "../../assets/icons/heart.svg";
import boxIcon from "../../assets/icons/box.svg";
import mailIcon from "../../assets/icons/mail.svg";
import styles from "./RegisterPage.module.css";

const registerSchema = z
  .object({
    name: z.string().trim().min(1, "El nombre es obligatorio"),
    lastName: z.string().trim().min(1, "Los apellidos son obligatorios"),
    email: z.email("El email no tiene un formato válido"),
    phone: z.string().trim().min(1, "El teléfono es obligatorio"),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { error: "Debes aceptar los términos y condiciones" }),
    newsletter: z.boolean(),
  })
  // Both passwords must be the same; the error goes under "Confirmar contraseña"
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

const SUCCESS_MESSAGE = "Te hemos enviado un email para confirmar tu cuenta";
const MAX_RESENDS = 5;
const CAPTCHA_MESSAGE = "Confirma que no eres un robot";

// How long we wait for Google before giving up (10 seconds)
const CAPTCHA_TIMEOUT_MS = 10000;

function getRegisterErrorMessage(err: unknown): string {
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
  return "No se ha podido crear la cuenta";
}

export function RegisterPage() {
  const [registerUser] = useRegisterMutation();
  const [resendVerification] = useResendVerificationMutation();
  const [done, setDone] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [resendCount, setResendCount] = useState(0);
  const [resendMessage, setResendMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Keeps the function that receives the token when Google answers
  const resolveTokenRef = useRef<(token: string) => void>(() => {});

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    // acceptTerms has no default: the box starts unticked (like LoginPage)
    // newsletter starts unticked too: a consent box cannot come ticked (GDPR)
    defaultValues: {
      name: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      newsletter: false,
    },
  });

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
          // If Google fails, the token is empty and the page shows CAPTCHA_MESSAGE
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

  const onSubmit = async (data: RegisterFormData) => {
    const recaptchaToken = await getRecaptchaToken();
    // Without a token the API would say no: we show the message and do not call it (like LoginPage)
    if (!recaptchaToken) {
      setError("root", { message: CAPTCHA_MESSAGE });
      return;
    }
    // Only the fields of the API: confirmPassword, acceptTerms and newsletter stay here
    const { name, lastName, email, phone, password } = data;
    try {
      await registerUser({ name, lastName, email, phone, password, recaptchaToken }).unwrap();
      setRegisteredEmail(email);
      setDone(true);
    } catch (err: unknown) {
      setError("root", { message: getRegisterErrorMessage(err) });
    } finally {
      window.grecaptcha?.reset(); // a token works only once
    }
  };

  const onResend = async () => {
    setResendCount(resendCount + 1);
    try {
      const result = await resendVerification({ email: registeredEmail }).unwrap();
      setResendMessage(result.message);
    } catch {
      setResendMessage("No se ha podido reenviar el email");
    }
  };

  // Left column (only on desktop): image and texts of the design.
  // The form and the "email sent" message both use it.
  const sideColumn = (
    <div className={styles.side}>
      <span className={styles.line} />
      <h2 className={styles.sideTitle}>Únete a Furniro</h2>
      <p className={styles.sideIntro}>
        Crea tu cuenta y descubre un mundo de muebles y decoración para tu hogar.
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
            <span>Descubre productos que encajan con tu estilo.</span>
          </div>
        </li>
        <li>
          <span className={styles.icon}>
            <img src={boxIcon} alt="" />
          </span>
          <div>
            <strong>Sigue tus pedidos</strong>
            <span>Consulta el estado de tus pedidos cuando quieras.</span>
          </div>
        </li>
      </ul>
    </div>
  );

  if (done) {
    return (
      <section className={styles.page}>
        {sideColumn}

        <div className={`${styles.panel} ${styles.done}`}>
          <span className={styles.doneIcon}>
            <img src={mailIcon} alt="" />
          </span>
          <h1>Revisa tu email</h1>
          <p role="status" className={styles.doneMessage}>
            {SUCCESS_MESSAGE}
          </p>
          <p className={styles.doneText}>
            Abre el enlace del email para activar tu cuenta. Caduca en 24 horas.
          </p>
          <p className={styles.doneText}>
            ¿No te ha llegado?{" "}
            <button
              type="button"
              className={styles.resend}
              disabled={resendCount >= MAX_RESENDS}
              onClick={() => void onResend()}
            >
              Reenviar email
            </button>
          </p>
          {resendMessage && (
            <p role="status" className={styles.doneText}>
              {resendMessage}
            </p>
          )}
          <Link to="/login" className={styles.loginButton}>
            Ir a iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  // The same eye button shows or hides both passwords
  const passwordType = showPassword ? "text" : "password";
  const eyeButton = (
    <button
      type="button"
      className={styles.eye}
      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
      onClick={() => setShowPassword(!showPassword)}
    >
      <img src={eyeIcon} alt="" />
    </button>
  );

  return (
    <section className={styles.page}>
      {sideColumn}

      <div className={styles.panel}>
        <div className={styles.top}>
          <div>
            <h1>Crear una cuenta</h1>
            <p className={styles.subtitle}>Únete a Furniro y empieza a comprar hoy.</p>
          </div>
          <p className={styles.login}>
            ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>

        {/* Arrow function: handleSubmit runs on submit, not while React draws */}
        <form
          className={styles.form}
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          noValidate
        >
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="name">Nombre</label>
              <input id="name" placeholder="Ana" autoComplete="given-name" {...register("name")} />
              {errors.name && <p className={styles.error}>{errors.name.message}</p>}
            </div>

            <div className={styles.field}>
              <label htmlFor="lastName">Apellidos</label>
              <input
                id="lastName"
                placeholder="López"
                autoComplete="family-name"
                {...register("lastName")}
              />
              {errors.lastName && <p className={styles.error}>{errors.lastName.message}</p>}
            </div>
          </div>

          {/* Email and Teléfono side by side, so the form fits a laptop screen */}
          <div className={styles.row}>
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
              <label htmlFor="phone">Teléfono</label>
              <input
                id="phone"
                type="tel"
                placeholder="611 22 33 44"
                autoComplete="tel"
                {...register("phone")}
              />
              {errors.phone && <p className={styles.error}>{errors.phone.message}</p>}
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Contraseña</label>
            <div className={styles.passwordBox}>
              <input
                id="password"
                type={passwordType}
                placeholder="Crea una contraseña"
                autoComplete="new-password"
                {...register("password")}
              />
              {eyeButton}
            </div>
            {errors.password && <p className={styles.error}>{errors.password.message}</p>}
          </div>

          <div className={styles.field}>
            <label htmlFor="confirmPassword">Confirmar contraseña</label>
            <div className={styles.passwordBox}>
              <input
                id="confirmPassword"
                type={passwordType}
                placeholder="Repite la contraseña"
                autoComplete="new-password"
                {...register("confirmPassword")}
              />
              {eyeButton}
            </div>
            {errors.confirmPassword && (
              <p className={styles.error}>{errors.confirmPassword.message}</p>
            )}
          </div>

          <label className={styles.check}>
            <input type="checkbox" {...register("acceptTerms")} />
            <span>
              Acepto los <strong>Términos y condiciones</strong> y la{" "}
              <strong>Política de privacidad</strong>.
            </span>
          </label>
          {errors.acceptTerms && <p className={styles.error}>{errors.acceptTerms.message}</p>}

          <label className={styles.check}>
            <input type="checkbox" {...register("newsletter")} />
            <span>Quiero recibir novedades y ofertas especiales.</span>
          </label>

          {/* Invisible: Google puts its badge at the bottom right */}
          <div id="recaptcha" />

          {errors.root && (
            <p role="alert" className={styles.error}>
              {errors.root.message}
            </p>
          )}

          <button type="submit" className={styles.submit} disabled={isSubmitting}>
            Crear cuenta
          </button>
        </form>
      </div>
    </section>
  );
}
