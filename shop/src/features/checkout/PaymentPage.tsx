import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { cartCleared } from "../cart/cartSlice";
import type { Address } from "./addressSchema";
import { useCreateOrderMutation } from "./checkoutApi";
import styles from "./PaymentPage.module.css";

function isValidCardNumber(cardNumber: string) {
  const digits = cardNumber.replaceAll(" ", "");
  const onlyNumbers = digits.split("").every((character) => "0123456789".includes(character));
  return digits.length === 16 && onlyNumbers;
}

function getOrderErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (typeof data === "object" && data !== null && "message" in data) {
      if (typeof data.message === "string") return data.message;
      if (Array.isArray(data.message) && data.message.every((item) => typeof item === "string")) {
        return data.message.join(" ");
      }
    }
  }
  return "No se pudo confirmar el pedido. Vuelve a intentarlo.";
}

export function PaymentPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const items = useAppSelector((state) => state.cart.items);
  const [createOrder, { isLoading: isOrdering }] = useCreateOrderMutation();
  const [cardNumber, setCardNumber] = useState("");
  const [error, setError] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);

  // The checkout sends the delivery address in the state of the navigation
  const navigationState = location.state as { address?: Address } | null;
  const address = navigationState?.address;

  // The order is created here, when the user pays, and not before:
  // an abandoned payment creates no order and takes no stock (COD-09).
  // The card number is not sent to the API: the payment is a demonstration.
  async function handlePay() {
    if (!address || isOrdering) return;
    if (!isValidCardNumber(cardNumber)) {
      setError("Escribe los 16 números de la tarjeta");
      return;
    }
    setError("");
    try {
      const order = await createOrder({
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        address,
      }).unwrap();
      setCreatedOrderId(order.id);
      dispatch(cartCleared());
    } catch (orderError) {
      setError(getOrderErrorMessage(orderError));
    }
  }

  if (createdOrderId) {
    return (
      <section className={styles.payment}>
        <span className={styles.check} aria-hidden="true">
          ✓
        </span>
        <h1>¡Gracias por tu compra!</h1>
        <p className={styles.muted}>Tu pedido se ha realizado correctamente.</p>

        <div className={styles.orderBox}>
          <p>Número de pedido</p>
          <strong>#{createdOrderId.slice(-8)}</strong>
        </div>

        <div className={styles.actions}>
          <Link to="/my-orders" className={styles.primary}>
            Ver mis pedidos
          </Link>
          <Link to="/" className={styles.secondary}>
            Seguir comprando
          </Link>
        </div>
      </section>
    );
  }

  // Without a delivery address or without products there is nothing to pay
  if (!address || items.length === 0) {
    return <Navigate to="/checkout" replace />;
  }

  return (
    <section className={styles.payment}>
      <h1>Pago (demostración)</h1>
      <p role="note" className={styles.muted}>
        Esto es una demostración: no se cobra dinero real
      </p>

      <label className={styles.field}>
        Número de tarjeta
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="1234 5678 9012 3456"
          value={cardNumber}
          onChange={(event) => setCardNumber(event.target.value)}
        />
      </label>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <button type="button" className={styles.primary} onClick={handlePay} disabled={isOrdering}>
        {isOrdering ? "Pagando…" : "Pagar"}
      </button>
    </section>
  );
}
