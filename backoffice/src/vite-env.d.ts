/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_VERSION?: string; // the pipeline sets it when it builds
  readonly VITE_RECAPTCHA_SITE_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Google reCAPTCHA (script in index.html): TypeScript does not know it
interface Grecaptcha {
  ready(callback: () => void): void;
  render(
    container: HTMLElement,
    params: {
      sitekey: string;
      size?: "invisible";
      callback?: (token: string) => void;
      "error-callback"?: () => void; // Google could not validate
      "expired-callback"?: () => void; // the token expired
    },
  ): number;
  execute(widgetId?: number): void;
  reset(widgetId?: number): void;
}

interface Window {
  grecaptcha?: Grecaptcha;
}
