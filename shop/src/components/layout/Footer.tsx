import { Link } from "react-router";
import { useGetHealthQuery } from "../../app/api";
import styles from "./Footer.module.css";

const columns = [
  { title: "Enlaces", items: ["Inicio", "Tienda", "Sobre nosotros", "Contacto"] },
  { title: "Ayuda", items: ["Formas de pago", "Devoluciones", "Política de privacidad"] },
];

export function Footer() {
  const { data, isError } = useGetHealthQuery();
  const webVersion = import.meta.env.VITE_APP_VERSION ?? "dev";
  const apiVersion = isError ? "sin conexión" : (data?.version ?? "...");

  return (
    <footer className={styles.footer}>
      <div className={styles.columns}>
        <section>
          <h2 className={styles.brand}>Furniro.</h2>
          <p className={styles.muted}>400 University Drive Suite 200 Coral Gables, FL 33134 USA</p>
        </section>
        {columns.map((column) => (
          <section key={column.title}>
            <h2 className={styles.title}>{column.title}</h2>
            {column.items.map((item) => (
              <Link key={item} to="/">
                {item}
              </Link>
            ))}
          </section>
        ))}
        <section>
          <h2 className={styles.title}>Newsletter</h2>
          <form className={styles.newsletter} onSubmit={(event) => event.preventDefault()}>
            <input type="email" placeholder="Tu email" aria-label="Email" />
            <button type="submit">Suscribirse</button>
          </form>
        </section>
      </div>
      <p className={styles.bottom}>
        © 2026 Furniro. Todos los derechos reservados.
        <small>
          Web {webVersion} · API {apiVersion}
        </small>
      </p>
    </footer>
  );
}
