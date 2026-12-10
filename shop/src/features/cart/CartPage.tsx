import styles from "./CartPage.module.css";
import trashCan from "../../assets/icons/trash-can.svg";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useGetShippingCostQuery } from "./cartApi";
import { itemRemoved, quantityChanged, selectCartTotals, type CartItem } from "./cartSlice";
import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import { HeaderBreadcrumb } from "../../components/layout/Header-BreadCrumb";
import { Features } from "../../components/layout/Features";

const breadcrumbs = [{ label: "Inicio", to: "/" }, { label: "Carrito" }];
export function CartPage() {
  const navigate = useNavigate();
  const items = useAppSelector((state) => state.cart.items);
  const isEmpty = items.length === 0;
  const totals = useAppSelector(selectCartTotals);
  const dispatch = useAppDispatch();
  const { data, isError } = useGetShippingCostQuery();
  const shipping = isEmpty ? 0 : (data?.shippingCost ?? 0);
  const shippingKnown = isEmpty || data !== undefined;
  const pendingText = isError ? "No disponible" : "Calculando…";

  return (
    <section>
      <HeaderBreadcrumb title="Carrito" breadcrumbs={breadcrumbs} />
      <div className={styles.layout}>
        <aside className={styles.cart}>
          <div className={styles.specsProduct}>
            <span />
            <h4>Producto</h4>
            <h4>Precio</h4>
            <h4>Cantidad</h4>
            <h4>Subtotal</h4>
            <span />
          </div>
          <div>
            {items.map((line) => (
              <section key={line.productId} className={styles.cartLine}>
                {line.imgURL ? (
                  <img className={styles.productImage} src={line.imgURL} alt={line.productName} />
                ) : (
                  <span className={styles.productImage} />
                )}
                <h4 className={styles.mutedText}>{line.productName}</h4>
                <h4 className={styles.mutedText}>
                  {formatEuro(priceWithTax(line.unitPrice, line.taxRate))}
                </h4>
                <QuantityInput line={line} />
                <h4>{formatEuro(priceWithTax(line.unitPrice, line.taxRate) * line.quantity)}</h4>
                <button
                  type="button"
                  className={styles.removeButton}
                  aria-label={`Quitar ${line.productName}`}
                  title={`Quitar ${line.productName}`}
                  onClick={() => dispatch(itemRemoved(line.productId))}
                >
                  <img src={trashCan} alt="" />
                </button>
              </section>
            ))}
            {isEmpty && <p className={styles.mutedText}>Tu carrito está vacío</p>}
          </div>
        </aside>
        <aside className={styles.cartTotal}>
          <h1>Total del carrito</h1>
          <div className={styles.totalRow}>
            <span>Subtotal sin IVA</span>
            <span>{formatEuro(totals.subtotal)}</span>
          </div>
          <div className={styles.totalRow}>
            <span>IVA</span>
            <span>{formatEuro(totals.vat)}</span>
          </div>
          <div className={styles.totalRow}>
            <span>Envío</span>
            <span>{shippingKnown ? formatEuro(shipping) : pendingText}</span>
          </div>
          <div className={styles.totalRow}>
            <span>Total</span>
            <span>{shippingKnown ? formatEuro(totals.total + shipping) : pendingText}</span>
          </div>
          <button
            className={styles.checkoutButton}
            disabled={isEmpty}
            onClick={() => navigate("/checkout")}
          >
            Finalizar compra
          </button>
        </aside>
      </div>
      <Features />
    </section>
  );
}
function QuantityInput({ line }: { line: CartItem }) {
  const dispatch = useAppDispatch();
  const [error, setError] = useState<string | null>(null);
  const [quantityText, setQuantityText] = useState(String(line.quantity));
  useEffect(() => {
    if (error === null) return;
    const timer = setTimeout(() => setError(null), 3000);
    return () => clearTimeout(timer);
  }, [error]);
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setQuantityText(event.target.value);
    if (event.target.value === "") return;
    const value = Number(event.target.value);
    if (!Number.isInteger(value) || value < 1) return;

    if (value > line.stock) {
      setError(`Solo quedan ${line.stock} unidades`);
      setQuantityText(String(line.quantity));
      return;
    }
    setError(null);
    dispatch(quantityChanged({ productId: line.productId, quantity: value }));
  }
  return (
    <div className={styles.quantityBox}>
      <input
        type="number"
        aria-label="Cantidad"
        className={styles.quantity}
        min={1}
        value={quantityText}
        onChange={handleChange}
        onBlur={() => {
          setError(null);
          setQuantityText(String(line.quantity));
        }}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
