import trophy from "../../assets/icons/trophy.svg";
import guarantee from "../../assets/icons/guarantee.svg";
import shipping from "../../assets/icons/shipping.svg";
import support from "../../assets/icons/support.svg";
import styles from "./Features.module.css";

const features = [
  { icon: trophy, title: "Alta calidad", text: "Materiales de primera" },
  { icon: guarantee, title: "Garantía", text: "Más de 2 años" },
  { icon: shipping, title: "Envío gratis", text: "Pedidos de más de 150 €" },
  { icon: support, title: "Soporte 24/7", text: "Atención dedicada" },
];

export function Features() {
  return (
    <section className={styles.features} aria-label="Ventajas">
      {features.map((feature) => (
        <div key={feature.title} className={styles.feature}>
          <img src={feature.icon} alt="" width={60} height={60} />
          <div>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
