/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_VERSION?: string; // the pipeline sets it when it builds
  readonly VITE_RECAPTCHA_SITE_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
interface Grecaptcha {
  ready(callback: () => void): void;
  render(
    container: HTMLElement,
    params: {
      sitekey: string;
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
    },
  ): number;
  reset(widgetId?: number): void;
}

interface Window {
  grecaptcha?: Grecaptcha;
}