import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { cartCleared } from "../cart/cartSlice";
import { useConfirmOrderMutation } from "./paymentApi";

export function PaymentPage() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.cart.items);
  const [confirmOrder, { isLoading }] = useConfirmOrderMutation();
  const [orderId, setOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setError(null);
    try {
      const lines = items.map((line) => ({ productId: line.productId, quantity: line.quantity }));
      const order = await confirmOrder({ lines }).unwrap();
      setOrderId(order.id);
      dispatch(cartCleared());
    } catch {
      setError("No se ha podido confirmar el pedido. Inténtalo de nuevo.");
    }
  }

  if (orderId) {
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

      <button type="button" onClick={handlePay} disabled={isLoading}>
        {isLoading ? "Pagando..." : "Pagar"}
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
