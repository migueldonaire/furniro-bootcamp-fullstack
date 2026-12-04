import { useState } from "react";
import { Link, useParams } from "react-router";
import { AddToCartButton } from "../cart/AddToCartButton";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useGetProductQuery } from "./catalogApi";
import styles from "./ProductPage.module.css";
import facebookIcon from "../../assets/icons/facebook.svg";
import linkedinIcon from "../../assets/icons/linkedin.svg";
import xIcon from "../../assets/icons/x.svg";

export function ProductPage() {
  const { productId } = useParams();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const {
    data: product,
    isLoading,
    error,
  } = useGetProductQuery(productId ?? "", {
    skip: !productId,
  });

  if (isLoading) return <p>Cargando producto...</p>;
  if (error || !product) return <p>Producto no encontrado</p>;

  const mainImage = selectedImage ?? product.images[0];
  const isSoldOut = product.stock === 0;
  const pageUrl = encodeURIComponent(window.location.href);
  const shareLinks = [
    {
      name: "Facebook",
      icon: facebookIcon,
      href: `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`,
    },
    {
      name: "LinkedIn",
      icon: linkedinIcon,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`,
    },
    { name: "X", icon: xIcon, href: `https://x.com/intent/post?url=${pageUrl}` },
  ];

  return (
    <section className={styles.page}>
      <nav aria-label="Miga de pan" className={styles.breadcrumb}>
        <Link to="/">Catálogo</Link>
        <span aria-hidden="true">›</span>
        <span>{product.title}</span>
      </nav>

      <div className={styles.content}>
        <div className={styles.gallery}>
          {mainImage ? (
            <img className={styles.mainImage} src={mainImage} alt={product.title} />
          ) : (
            <div className={styles.imageEmpty}>No existe imagen</div>
          )}
          {product.images.length > 1 && (
            <div className={styles.thumbnails}>
              {product.images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  className={image === mainImage ? styles.thumbnailActive : styles.thumbnail}
                  aria-label={`Ver foto ${index + 1}`}
                  onClick={() => setSelectedImage(image)}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.info}>
          <h1 className={styles.title}>{product.title}</h1>
          <p className={styles.price}>
            {formatEuro(priceWithTax(product.basePrice, product.taxRate))}
          </p>
          <p className={styles.description}>{product.description}</p>

          {isSoldOut ? (
            <>
              <p className={styles.soldOut}>Agotado</p>
              <button type="button" className={styles.disabledButton} disabled>
                Añadir al carrito
              </button>
            </>
          ) : (
            <>
              <p className={styles.stock}>{product.stock} unidades disponibles</p>
              <div className={styles.addToCart}>
                <AddToCartButton
                  product={{
                    productId: product.id,
                    productName: product.title,
                    unitPrice: product.basePrice,
                    taxRate: product.taxRate,
                    imgURL: product.images[0] ?? null,
                    stock: product.stock,
                  }}
                />
              </div>
            </>
          )}

          <dl className={styles.details}>
            <dt>SKU</dt>
            <dd>{product.sku}</dd>
            <dt>Categoría</dt>
            <dd>{product.categoryName}</dd>
            <dt>Compartir</dt>
            <dd className={styles.share}>
              {shareLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Compartir en ${link.name}`}
                >
                  <img src={link.icon} alt="" />
                </a>
              ))}
            </dd>
          </dl>
        </div>
      </div>
    </section>
  );
}
