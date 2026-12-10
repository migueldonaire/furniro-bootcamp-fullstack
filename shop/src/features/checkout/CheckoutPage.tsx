import { useState } from "react";
import { useNavigate } from "react-router";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { HeaderBreadcrumb } from "../../components/layout/Header-BreadCrumb";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useGetShippingCostQuery } from "../cart/cartApi";
import { cartCleared, selectCartTotals } from "../cart/cartSlice";
import { AddressForm } from "./AddressForm";
import type { Address } from "./addressSchema";
import { useCreateOrderMutation, useGetUsualAddressQuery } from "./checkoutApi";
import styles from "./CheckoutPage.module.css";

const breadcrumbs = [{ label: "Inicio", to: "/" }, { label: "Finalizar compra" }];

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

export function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [address, setAddress] = useState<Address | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [createOrder, { isLoading: isOrdering, isSuccess: orderCreated }] =
    useCreateOrderMutation();
  const { data: usualAddress, isLoading, isError } = useGetUsualAddressQuery();
  const items = useAppSelector((state) => state.cart.items);
  const totals = useAppSelector(selectCartTotals);
  const { data: shipping, isError: shippingError } = useGetShippingCostQuery(undefined, {
    skip: items.length === 0,
  });
  const shippingCost = items.length === 0 ? 0 : shipping?.shippingCost;
  const shippingStatus = shippingError ? "No disponible" : "Calculando…";
  const canConfirm =
    address !== null &&
    items.length > 0 &&
    shippingCost !== undefined &&
    !isOrdering &&
    !orderCreated;

  async function confirmOrder() {
    if (!canConfirm || !address) return;
    setOrderError(null);
    try {
      const order = await createOrder({
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        address,
      }).unwrap();
      dispatch(cartCleared());
      await navigate(`/payment/${order.id}`);
    } catch (error) {
      setOrderError(getOrderErrorMessage(error));
    }
  }

  return (
    <section className={styles.checkout}>
      <HeaderBreadcrumb title="Finalizar compra" breadcrumbs={breadcrumbs} />

      <div className={styles.columns}>
        <div className={styles.delivery}>
          <h2>Dirección de entrega</h2>
          {isLoading ? (
            <p role="status">Cargando dirección habitual...</p>
          ) : (
            <>
              {isError && (
                <p role="alert">
                  No se pudo cargar tu dirección habitual. Puedes escribirla a mano.
                </p>
              )}
              <AddressForm
                initialAddress={usualAddress}
                onChange={() => setAddress(null)}
                onSubmit={setAddress}
              />
            </>
          )}
          {address && (
            <p role="status">
              Dirección guardada. Envío a {address.fullName}, {address.street}, {address.postalCode}{" "}
              {address.city}.
            </p>
          )}
        </div>

        <aside aria-label="Resumen del pedido">
          <table className={styles.totals}>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td>
                    <span>{item.productName}</span> × {item.quantity}
                  </td>
                  <td>{formatEuro(priceWithTax(item.unitPrice, item.taxRate) * item.quantity)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={2}>Tu carrito está vacío</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Subtotal sin IVA</th>
                <td>{formatEuro(totals.subtotal)}</td>
              </tr>
              <tr>
                <th scope="row">IVA</th>
                <td>{formatEuro(totals.vat)}</td>
              </tr>
              <tr>
                <th scope="row">Envío</th>
                <td>{shippingCost === undefined ? shippingStatus : formatEuro(shippingCost)}</td>
              </tr>
              <tr>
                <th scope="row">Total</th>
                <td className={styles.total}>
                  {shippingCost === undefined
                    ? shippingStatus
                    : formatEuro(totals.total + shippingCost)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className={styles.payment}>
            <p>
              <input
                type="radio"
                defaultChecked
                disabled
                aria-label="Transferencia bancaria seleccionada"
              />{" "}
              Transferencia bancaria
            </p>
            <p className={styles.paymentNote}>
              Realiza el pago en nuestra cuenta bancaria. Usa el número del pedido como referencia.
              Enviaremos el pedido cuando recibamos el pago.
            </p>
            <p className={styles.paymentNote}>
              <input type="radio" disabled aria-label="Transferencia bancaria" /> Transferencia
              bancaria
            </p>
            <p className={styles.paymentNote}>
              <input type="radio" disabled aria-label="Pago contra reembolso" /> Pago contra
              reembolso
            </p>
            <p>
              Utilizaremos tus datos personales para gestionar tu cuenta y mejorar tu experiencia en
              la tienda, tal como se explica en nuestra <strong>política de privacidad</strong>.
            </p>

            {orderError && <p role="alert">{orderError}</p>}
            <button type="button" disabled={!canConfirm} onClick={() => void confirmOrder()}>
              {isOrdering ? "Confirmando…" : "Confirmar pedido"}
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
