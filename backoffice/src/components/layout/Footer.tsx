import { useGetHealthQuery } from "../../app/api";
import styles from "./Footer.module.css";

// Shows the version of the web and of the API: useful to check a deploy
export function Footer() {
  const { data, isError } = useGetHealthQuery();
  const webVersion = import.meta.env.VITE_APP_VERSION ?? "dev";

  return (
    <footer className={styles.footer}>
      <p>
        <strong>Furniro Backoffice</strong> · Proyecto educativo de los alumnos de The Bridge
      </p>
      <p>
        Web {webVersion} · API {isError ? "sin conexión" : (data?.version ?? "...")}
      </p>
    </footer>
  );
}
