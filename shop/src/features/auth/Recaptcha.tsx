import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

const SCRIPT_ID = "recaptcha-script";
// render=explicit: Google does not draw anything by itself, we call render()
const SCRIPT_SRC = "https://www.google.com/recaptcha/api.js?render=explicit";

export type RecaptchaHandle = { reset: () => void };

type RecaptchaProps = {
  onChange: (token: string | null) => void;
  ref?: Ref<RecaptchaHandle>; // React 19: ref is a normal prop
};

// Adds the Google script once and waits until it has loaded
function loadRecaptchaScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.grecaptcha) {
      resolve();
      return;
    }
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("reCAPTCHA failed to load")), {
      once: true,
    });
  });
}

export function Recaptcha({ onChange, ref }: RecaptchaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<number | null>(null);
  // Always call the latest onChange without re-running the effect
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // The parent can call recaptchaRef.current.reset()
  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widgetIdRef.current !== null) window.grecaptcha?.reset(widgetIdRef.current);
      onChangeRef.current(null);
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;

    loadRecaptchaScript()
      .then(() => {
        window.grecaptcha?.ready(() => {
          if (cancelled || !window.grecaptcha) return;
          // A fresh element each time: Google can't render twice in the same one
          const element = document.createElement("div");
          container.appendChild(element);
          widgetIdRef.current = window.grecaptcha.render(element, {
            sitekey: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
            callback: (token) => onChangeRef.current(token),
            "expired-callback": () => onChangeRef.current(null),
          });
        });
      })
      .catch(() => onChangeRef.current(null));

    return () => {
      cancelled = true;
      container.innerHTML = ""; // remove the widget when the page unmounts
      widgetIdRef.current = null;
    };
  }, []);

  return <div ref={containerRef} />;
}