import { formatEuro } from "../../lib/money";
import { useGetMyOrdersQuery } from "./myOrdersApi";

const dateFormatter = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });
const statusLabels = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export function MyOrdersPage() {
  const { currentData: orders, isFetching, isError } = useGetMyOrdersQuery();

  return (
    <section>
      <h1>Mis pedidos</h1>
      {isError ? (
        <p role="alert">No se pudieron cargar tus pedidos.</p>
      ) : isFetching && !orders ? (
        <p role="status">Cargando pedidos…</p>
      ) : orders?.length ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Estado</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <time dateTime={order.orderDate}>
                    {dateFormatter.format(new Date(order.orderDate))}
                  </time>
                </td>
                <td>{statusLabels[order.status]}</td>
                <td>{formatEuro(order.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Todavía no has hecho ningún pedido</p>
      )}
    </section>
  );
}
