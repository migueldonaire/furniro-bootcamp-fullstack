import { skipToken } from "@reduxjs/toolkit/query";
import { Link, useParams } from "react-router";
import { formatEuro } from "../../lib/money";
import { useGetMyOrderQuery } from "./myOrdersApi";
import { orderDateFormatter, orderStatusLabels } from "./orderPresentation";

export function MyOrderPage() {
  const { orderId } = useParams();
  const { currentData: order, error, isFetching } = useGetMyOrderQuery(orderId ?? skipToken);
  const notFound = error && "status" in error && (error.status === 404 || error.status === 400);

  return (
    <section>
      <Link to="/my-orders">Volver a mis pedidos</Link>
      <h1>Detalle de mi pedido</h1>
      {error || !orderId ? (
        <p role="alert">
          {notFound || !orderId ? "Pedido no encontrado" : "No se pudo cargar el pedido."}
        </p>
      ) : isFetching && !order ? (
        <p role="status">Cargando pedido…</p>
      ) : order ? (
        <>
          <p>
            <time dateTime={order.orderDate}>
              {orderDateFormatter.format(new Date(order.orderDate))}
            </time>
            {" · "}
            {orderStatusLabels[order.status]}
          </p>
          <table>
            <caption>Productos del pedido</caption>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">SKU</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Precio unitario sin IVA</th>
                <th scope="col">IVA</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line) => (
                <tr key={line.id}>
                  <th scope="row">{line.productName}</th>
                  <td>{line.sku}</td>
                  <td>{line.quantity}</td>
                  <td>{formatEuro(line.unitPrice)}</td>
                  <td>{line.taxRate} %</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl>
            <dt>Subtotal</dt>
            <dd>{formatEuro(order.subtotal)}</dd>
            <dt>IVA</dt>
            <dd>{formatEuro(order.vat)}</dd>
            <dt>Envío</dt>
            <dd>{formatEuro(order.shippingCost)}</dd>
            <dt>Total</dt>
            <dd>{formatEuro(order.total)}</dd>
          </dl>
          <h2>Dirección de entrega</h2>
          <p>
            {order.address.fullName}
            <br />
            {order.address.street}
            <br />
            {order.address.postalCode} {order.address.city}
            {order.address.province && `, ${order.address.province}`}
            <br />
            {order.address.country}
            <br />
            {order.address.phone}
          </p>
        </>
      ) : null}
    </section>
  );
}
