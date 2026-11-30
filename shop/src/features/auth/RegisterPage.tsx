import { useRef, useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRegisterMutation } from "./authApi";
import { Recaptcha, type RecaptchaHandle } from "./Recaptcha";
import styles from "./RegisterPage.module.css";

const registerSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  lastName: z.string().trim().min(1, "Los apellidos son obligatorios"),
  email: z.email("El email no tiene un formato válido"),
  phone: z.string().trim().min(1, "El teléfono es obligatorio"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  recaptchaToken: z.string().min(1, "Confirma que no eres un robot"),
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
  const recaptchaRef = useRef<RecaptchaHandle>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", lastName: "", email: "", phone: "", password: "", recaptchaToken: "" },
  });

  const handleCaptcha = (token: string | null) => {
    setValue("recaptchaToken", token ?? "", { shouldValidate: token !== null });
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await registerUser(data).unwrap();
      setDone(true);
    } catch (err: unknown) {
      setError("root", { message: getRegisterErrorMessage(err) });
      recaptchaRef.current?.reset();
    }
  };

  if (done) {
    return (
      <section className={styles.page}>
        <h1>Crear cuenta</h1>
        <p role="status" className={styles.success}>{SUCCESS_MESSAGE}</p>
        <Link to="/login">Ir a iniciar sesión</Link>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <h1>Crear cuenta</h1>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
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
        <input id="password" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password && <p className={styles.error}>{errors.password.message}</p>}

        <input type="hidden" {...register("recaptchaToken")} />
        <Recaptcha ref={recaptchaRef} onChange={handleCaptcha} />
        {errors.recaptchaToken && <p className={styles.error}>{errors.recaptchaToken.message}</p>}

        {errors.root && <p role="alert" className={styles.error}>{errors.root.message}</p>}

        <button type="submit" disabled={isSubmitting}>Crear cuenta</button>
      </form>
    </section>
  );
}