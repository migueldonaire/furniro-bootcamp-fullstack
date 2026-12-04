import { Link } from "react-router";
import styles from "./ProductCard.module.css";

type ProductCardProps = {
  id: string;
  imgURL: string | null;
  title: string;
  description: string;
  price: string;
  isSoldOut: boolean;
};

export function ProductCard({
  id,
  imgURL,
  title,
  description,
  price,
  isSoldOut,
}: ProductCardProps) {
  return (
    <article className={styles.card}>
      <Link to={`/products/${id}`} className={styles.link}>
        {isSoldOut && <span className={styles.soldOut}>Agotado</span>}
        {imgURL ? (
          <img className={styles.image} src={imgURL} alt={title} />
        ) : (
          <div className={styles.imageEmpty}>No existe imagen</div>
        )}
        <div className={styles.cardText}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.description}>{description}</p>
          <p className={styles.price}>{price}</p>
        </div>
      </Link>
    </article>
  );
}
