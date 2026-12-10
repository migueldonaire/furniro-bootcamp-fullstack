import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import styles from "./SearchBar.module.css";

const SEARCH_DELAY = 1000;

type SearchBarProps = {
  onClose: () => void;
};

export function SearchBar({ onClose }: Readonly<SearchBarProps>) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [text, setText] = useState(searchParams.get("search") ?? "");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function goToSearch(value: string, replace: boolean) {
    const search = value.trim();
    navigate(search ? `/?search=${encodeURIComponent(search)}` : "/", { replace });
  }

  function changeText(value: string) {
    setText(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => goToSearch(value, location.pathname === "/"),
      SEARCH_DELAY,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.clearTimeout(timer.current);
    goToSearch(text, false);
    onClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") onClose();
  }

  return (
    <div className={styles.bar}>
      <form role="search" className={styles.form} onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <div className={styles.field}>
          <button type="submit" className={styles.searchButton} aria-label="Enviar búsqueda">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-5-5" />
            </svg>
          </button>
          <input
            type="text"
            aria-label="Buscar productos"
            placeholder="Buscar productos…"
            maxLength={100}
            value={text}
            onChange={(event) => changeText(event.target.value)}
            autoFocus
          />
          {text && (
            <button
              type="button"
              className={styles.clear}
              aria-label="Borrar búsqueda"
              onClick={() => changeText("")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
        <button type="button" className={styles.close} aria-label="Cerrar" onClick={onClose}>
          <span className={styles.closeText}>Cerrar</span>
          <svg className={styles.closeIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 15 6-6 6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}
