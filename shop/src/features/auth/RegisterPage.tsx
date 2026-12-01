import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRegisterMutation } from "./authApi";
import styles from "./RegisterPage.module.css";

const registerSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  lastName: z.string().trim().min(1, "Los apellidos son obligatorios"),
  email: z.email("El email no tiene un formato válido"),
  phone: z.string().trim().min(1, "El teléfono es obligatorio"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

type RegisterFormData = z.infer<typeof registerSchema>;

const SUCCESS_MESSAGE = "Te hemos enviado un email para confirmar tu cuenta";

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
  const [done, setDone] = useState(false);
  // Keeps the function that receives the token when Google answers
  const resolveTokenRef = useRef<(token: string) => void>(() => {});

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", lastName: "", email: "", phone: "", password: "" },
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
        });
      }
    });
  }, []);

  // Asks Google for a token and waits until it arrives
  function getRecaptchaToken(): Promise<string> {
    if (!window.grecaptcha) return Promise.resolve(""); // in the tests
    return new Promise((resolve) => {
      resolveTokenRef.current = resolve;
      window.grecaptcha?.execute();
    });
  }

  const onSubmit = async (data: RegisterFormData) => {
    const recaptchaToken = await getRecaptchaToken();
    try {
      await registerUser({ ...data, recaptchaToken }).unwrap();
      setDone(true);
    } catch (err: unknown) {
      setError("root", { message: getRegisterErrorMessage(err) });
    } finally {
      window.grecaptcha?.reset(); // a token works only once
    }
  };

  if (done) {
    return (
      <section className={styles.page}>
        <h1>Crear cuenta</h1>
        <p role="status" className={styles.success}>
          {SUCCESS_MESSAGE}
        </p>
        <Link to="/login">Ir a iniciar sesión</Link>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <h1>Crear cuenta</h1>
      {/* Arrow function: handleSubmit runs on submit, not while React draws */}
      <form
        className={styles.form}
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        noValidate
      >
        <label htmlFor="name">Nombre</label>
        <input id="name" autoComplete="given-name" {...register("name")} />
        {errors.name && <p className={styles.error}>{errors.name.message}</p>}

        <label htmlFor="lastName">Apellidos</label>
        <input id="lastName" autoComplete="family-name" {...register("lastName")} />
        {errors.lastName && <p className={styles.error}>{errors.lastName.message}</p>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <p className={styles.error}>{errors.email.message}</p>}

        <label htmlFor="phone">Teléfono</label>
        <input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
        {errors.phone && <p className={styles.error}>{errors.phone.message}</p>}

        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
        {errors.password && <p className={styles.error}>{errors.password.message}</p>}

        {/* Invisible: Google puts its badge at the bottom right */}
        <div id="recaptcha" />

        {errors.root && (
          <p role="alert" className={styles.error}>
            {errors.root.message}
          </p>
        )}

        <button type="submit" disabled={isSubmitting}>
          Crear cuenta
        </button>
      </form>
    </section>
  );
}
