import { useState } from "react";
import { Link, useParams } from "react-router";
import styles from "./PaymentPage.module.css";

function isValidCardNumber(cardNumber: string) {
  const digits = cardNumber.replaceAll(" ", "");
  const onlyNumbers = digits.split("").every((character) => "0123456789".includes(character));
  return digits.length === 16 && onlyNumbers;
}

export function PaymentPage() {
  const { orderId = "" } = useParams();
  const [cardNumber, setCardNumber] = useState("");
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);

  const reference = `#${orderId.slice(-8)}`;

  function handlePay() {
    if (!isValidCardNumber(cardNumber)) {
      setError("Escribe los 16 números de la tarjeta");
      return;
    }
    setPaid(true);
  }

  if (paid) {
    return (
      <section className={styles.payment}>
        <span className={styles.check} aria-hidden="true">
          ✓
        </span>
        <h1>¡Gracias por tu compra!</h1>
        <p className={styles.muted}>Tu pedido se ha realizado correctamente.</p>

        <div className={styles.orderBox}>
          <p>Número de pedido</p>
          <strong>{reference}</strong>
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

  return (
    <section className={styles.payment}>
      <h1>Pago (demostración)</h1>
      <p role="note" className={styles.muted}>
        Esto es una demostración: no se cobra dinero real
      </p>

      <div className={styles.orderBox}>
        <p>Número de pedido</p>
        <strong>{reference}</strong>
      </div>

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

      <button type="button" className={styles.primary} onClick={handlePay}>
        Pagar
      </button>
    </section>
  );
}
