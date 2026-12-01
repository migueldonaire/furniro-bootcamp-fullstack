# reCAPTCHA v2 invisible en la tienda, versión sencilla

No hay casilla: Google pone una insignia abajo a la derecha. Al pulsar "Registrarse", Google comprueba al usuario en segundo plano y solo le enseña un reto (las fotos) si sospecha.

La clave de Google tiene que ser de tipo **v2 → Insignia de reCAPTCHA invisible**. Una clave de "casilla" no sirve.

## 1. `shop/index.html`, dentro del `<head>`

```html
<script src="https://www.google.com/recaptcha/api.js?render=explicit" defer></script>
```

Con `defer` se ejecuta antes que el código de React, así que `window.grecaptcha` ya existe cuando se monta la página.

## 2. `RegisterPage.tsx`: preparar el captcha invisible

```tsx
// Guarda la función que recibe el token cuando Google responde
const resolveTokenRef = useRef<(token: string) => void>(() => {});

useEffect(() => {
  window.grecaptcha?.ready(() => {
    const box = document.getElementById("recaptcha");
    if (box && box.childElementCount === 0) {
      window.grecaptcha?.render(box, {
        sitekey: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
        size: "invisible",
        callback: (token) => resolveTokenRef.current(token),
      });
    }
  });
}, []);

// en el JSX (no se ve: Google pone la insignia)
<div id="recaptcha" />
```

- `childElementCount === 0`: evita el error "already rendered", que sale en desarrollo porque StrictMode ejecuta el efecto dos veces.
- `?.`: en los tests de Vitest no existe Google y así no fallan.

## 3. `RegisterPage.tsx`: pedir el token al enviar

```tsx
// Pide el token a Google y espera a que llegue
function getRecaptchaToken(): Promise<string> {
  if (!window.grecaptcha) return Promise.resolve(""); // en los tests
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
    window.grecaptcha?.reset(); // el token solo vale una vez
  }
};
```

El token no va en el formulario (ni en zod ni en `defaultValues`): se pide justo al enviar.

## 4. `vite-env.d.ts`

TypeScript no conoce `window.grecaptcha`: hay que declararlo.

```ts
interface Grecaptcha {
  ready(callback: () => void): void;
  render(
    container: HTMLElement,
    params: { sitekey: string; size?: "invisible"; callback?: (token: string) => void },
  ): number;
  execute(widgetId?: number): void;
  reset(widgetId?: number): void;
}

interface Window {
  grecaptcha?: Grecaptcha;
}
```

## 5. El escenario "Sin pasar el CAPTCHA"

No hay casilla que dejar sin marcar. El escenario es: la API recibe un token que Google no da por bueno y responde 400 con "Confirma que no eres un robot". Se prueba en la API con un `RecaptchaService` falso.

## La API

`RecaptchaService` hace un `fetch` a `https://www.google.com/recaptcha/api/siteverify` con `RECAPTCHA_SECRET` y el token, y mira `success`. Sin librerías.

## Variables

| Dónde | Variable |
|---|---|
| `shop/.env` (local) y entorno de GitHub (`RECAPTCHA_SITE_KEY`, la pasa `deploy.yml`) | `VITE_RECAPTCHA_SITE_KEY` |
| `api/.env` (local) y Render | `RECAPTCHA_SECRET` |

## En local

Google tiene unas claves de prueba que siempre aprueban (valen también para invisible). Están en su FAQ: https://developers.google.com/recaptcha/docs/faq ("I'd like to run automated tests with reCAPTCHA").

- `shop/.env`: `VITE_RECAPTCHA_SITE_KEY=` la clave del sitio de prueba
- `api/.env`: `RECAPTCHA_SECRET=` la clave secreta de prueba
