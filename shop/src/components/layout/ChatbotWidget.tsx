import { useState } from "react";
import styles from "./ChatbotWidget.module.css";

// The chatbot is made by the data bootcamp. We only show their web inside an iframe.
// Without VITE_CHATBOT_URL the shop shows nothing.
export function ChatbotWidget() {
  const chatbotUrl = import.meta.env.VITE_CHATBOT_URL;
  const [isOpen, setIsOpen] = useState(false);
  // The iframe is created the first time the panel opens, and then it stays (the chat is not lost on close)
  const [hasBeenOpened, setHasBeenOpened] = useState(false);

  if (!chatbotUrl) return null;

  function openPanel() {
    setIsOpen(true);
    setHasBeenOpened(true);
  }

  return (
    <>
      <section
        className={isOpen ? styles.panel : styles.panelHidden}
        aria-label="Asistente de Furniro"
        aria-hidden={!isOpen}
      >
        <header className={styles.panelHeader}>
          <div>
            <p className={styles.panelTitle}>Asistente de Furniro</p>
            <p className={styles.panelSubtitle}>Pregúntame por nuestros muebles</p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => setIsOpen(false)}
            aria-label="Cerrar el asistente"
          >
            ✕
          </button>
        </header>
        {hasBeenOpened && (
          <iframe
            className={styles.frame}
            src={chatbotUrl}
            title="Chat con el asistente de Furniro"
          />
        )}
      </section>

      {!isOpen && (
        <button
          type="button"
          className={styles.openButton}
          onClick={openPanel}
          aria-label="Abrir el asistente"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.4 3.7A1 1 0 0 1 4 18.9V5.5Z"
              fill="currentColor"
            />
          </svg>
        </button>
      )}
    </>
  );
}
