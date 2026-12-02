import { useState } from "react";
import { useParams } from "react-router";

export function PaymentPage() {
  const { orderId } = useParams();
  const [paid, setPaid] = useState(false);

  if (paid) {
    return (
      <section>
        <h1>¡Gracias por tu compra!</h1>
        <p>Número de pedido: {orderId}</p>
      </section>
    );
  }

  return (
    <section>
      <h1>Pago (demostración)</h1>
      <p role="note">Esto es una demostración: no se cobra dinero real</p>

      <label>
        Número de tarjeta
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="1234 5678 9012 3456"
        />
      </label>

      <button type="button" onClick={() => setPaid(true)}>
        Pagar
      </button>
    </section>
  );
}
