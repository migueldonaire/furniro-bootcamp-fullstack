import theBridgeLogo from "../../assets/images/thebridge-logo.svg";
import styles from "./AboutPage.module.css";

const facts = [
  { number: "13", label: "alumnos" },
  { number: "6", label: "equipos" },
  { number: "3", label: "meses de bootcamp" },
];

export function AboutPage() {
  return (
    <section className={styles.page}>
      <h1>Sobre nosotros</h1>
      <p className={styles.lead}>
        Furniro es el proyecto final del bootcamp de desarrollo Full Stack de The Bridge en
        València.
      </p>

      <ul className={styles.facts}>
        {facts.map((fact) => (
          <li key={fact.label}>
            <strong>{fact.number}</strong>
            {fact.label}
          </li>
        ))}
      </ul>

      <p>
        La hemos hecho en equipo, como en una empresa: tarjetas en Jira, una rama por tarjeta,
        revisión entre compañeros y tests antes de cada cambio. Cada equipo lleva una parte: acceso,
        catálogo, carrito y pago, compra, productos, y pedidos y clientes.
      </p>
      <p>
        Por dentro hay una tienda y un panel de administración en React, una API en NestJS y una
        base de datos PostgreSQL. Cada cambio pasa sus pruebas y se publica solo.
      </p>
      <img className={styles.logo} src={theBridgeLogo} alt="The Bridge" />
      <p className={styles.muted}>
        Es una tienda de demostración: los muebles no existen y no se cobra dinero real.
      </p>
    </section>
  );
}
