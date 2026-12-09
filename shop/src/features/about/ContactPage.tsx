import styles from "./ContactPage.module.css";

// The map of Google Maps for that address, ready to embed (no API key needed)
const MAP_URL =
  "https://www.google.com/maps?q=ADEIT+Fundaci%C3%B3n+Universidad-Empresa+de+Val%C3%A8ncia&output=embed";

export function ContactPage() {
  return (
    <section className={styles.page}>
      <h1>Contacto</h1>

      <address className={styles.address}>
        <strong>ADEIT, Fundación Universidad-Empresa de València</strong>
        <span>Plaza Virgen de la Paz, 3</span>
        <span>46001 València</span>
      </address>

      <iframe
        className={styles.map}
        title="Mapa de ADEIT en València"
        src={MAP_URL}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </section>
  );
}
