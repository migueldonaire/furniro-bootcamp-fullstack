import styles from "./InfoPage.module.css";

// One page for the three help links of the footer: only the title changes
export function InfoPage({ title }: { title: string }) {
  return (
    <section className={styles.page}>
      <h1>{title}</h1>
      <p>
        Furniro es un proyecto educativo desarrollado por los alumnos del bootcamp Full Stack de The
        Bridge en València. No es una tienda real: no se venden productos ni se cobra dinero.
      </p>
    </section>
  );
}
