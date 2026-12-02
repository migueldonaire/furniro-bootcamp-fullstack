import { useState } from "react";
import { Link, useParams } from "react-router";
import { formatEuro, priceWithTax } from "../../lib/money";
import { type OrderStatus, useGetAdminOrderQuery, useUpdateOrderStatusMutation } from "./ordersApi";
import styles from "./OrderPage.module.css";

// Same texts and colors as the list (OrdersPage)
const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING: styles.badgePending,
  SHIPPED: styles.badgeShipped,
  DELIVERED: styles.badgeDelivered,
  CANCELLED: styles.badgeCancelled,
};

const STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[];

// Only for the green/red hint. The real rule lives in the API (admin-orders.service.ts)
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const COUNTRY_NAMES: Record<string, string> = { ES: "España" };

function getErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const { message } = error.data as { message?: string };
    if (message) {
      return message;
    }
  }
  return "No se ha podido cambiar el estado";
}

type OrderStatusCardProps = { orderId: string; status: OrderStatus };

// The API decides which changes are allowed; the card only shows its answer
function OrderStatusCard({ orderId, status }: Readonly<OrderStatusCardProps>) {
  const [selected, setSelected] = useState(status);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [updateOrderStatus, { isLoading }] = useUpdateOrderStatusMutation();

  const isChanged = selected !== status;
  const isAllowed = ALLOWED_TRANSITIONS[status].includes(selected);
  const hintClass = isAllowed ? styles.statusAllowed : styles.statusDenied;

  async function save() {
    setErrorMessage(undefined);
    try {
      await updateOrderStatus({ id: orderId, status: selected }).unwrap();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <section className={styles.card} aria-labelledby="order-status">
      <h2 id="order-status" className={styles.cardTitle}>
        Estado del pedido
      </h2>

      <div className={styles.statusForm}>
        <label htmlFor="order-status-select" className={styles.statusLabel}>
          Cambiar estado
        </label>
        <select
          id="order-status-select"
          className={isChanged ? `${styles.statusSelect} ${hintClass}` : styles.statusSelect}
          value={selected}
          aria-invalid={isChanged && !isAllowed}
          aria-describedby={isChanged ? "order-status-hint" : undefined}
          onChange={(event) => setSelected(event.target.value as OrderStatus)}
        >
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
        {isChanged && (
          <p id="order-status-hint" className={`${styles.statusHint} ${hintClass}`}>
            {isAllowed ? "✓ Cambio permitido" : "✗ Cambio no permitido"}
          </p>
        )}
        <button
          type="button"
          className={styles.statusButton}
          disabled={isLoading || selected === status}
          onClick={() => void save()}
        >
          Guardar estado
        </button>
      </div>

      {errorMessage && (
        <p className={styles.statusError} role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  );
}

// "2026-11-02T17:30:00Z" -> "02/11/2026 18:30"
function formatDateTime(isoDate: string) {
  const date = new Date(isoDate);
  const day = date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return `${day} ${time}`;
}

export function OrderPage() {
  const { orderId = "" } = useParams();
  const { data: order, isLoading, isError } = useGetAdminOrderQuery(orderId);

  if (isLoading) {
    return <p className={styles.feedback}>Cargando...</p>;
  }

  if (isError || !order) {
    return (
      <section className={styles.page}>
        <h1 className={styles.title}>Pedido no encontrado</h1>
        <Link to="/orders" className={styles.backButton}>
          Volver a pedidos
        </Link>
      </section>
    );
  }

  // The total comes from the API. Here only the breakdown: subtotal without VAT and the VAT
  const subtotal = order.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const vat = Math.round((order.total - order.shippingCost - subtotal) * 100) / 100;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>Detalle del pedido</h1>
            <span className={`${styles.badge} ${STATUS_BADGE_CLASSES[order.status]}`}>
              {STATUS_LABELS[order.status]}
            </span>
          </div>
          <div className={styles.meta}>
            <span>
              Fecha: <strong>{formatDateTime(order.orderDate)}</strong>
            </span>
            <span className={styles.orderNumber}>
              Nº de pedido: <code>{order.id}</code>
              <button
                type="button"
                className={styles.copyButton}
                aria-label="Copiar número de pedido"
                onClick={() => void navigator.clipboard.writeText(order.id)}
              >
                <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V5a2 2 0 0 1 2-2h8" />
                </svg>
              </button>
            </span>
          </div>
        </div>

        <Link to="/orders" className={styles.backButton}>
          ← Volver a pedidos
        </Link>
      </header>

      <div className={styles.layout}>
        <section className={styles.card} aria-labelledby="order-products">
          <h2 id="order-products" className={styles.cardTitle}>
            Productos del pedido
          </h2>

          <div>
            <table className={styles.table}>
              <thead className={styles.tableHead}>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Precio sin IVA</th>
                  <th scope="col">IVA</th>
                  <th scope="col" className={styles.alignRight}>
                    Total línea
                  </th>
                </tr>
              </thead>
              <tbody className={styles.tableBody}>
                {order.lines.map((line) => (
                  <tr key={line.id} className={styles.tableRow}>
                    <td className={styles.cellProduct}>
                      <div className={styles.product}>
                        {line.imageUrl ? (
                          <img src={line.imageUrl} alt="" className={styles.thumb} />
                        ) : (
                          <span className={styles.thumb} aria-hidden="true" />
                        )}
                        {/* Name and SKU together: both say which product it is */}
                        <div className={styles.productInfo}>
                          <span>{line.productName}</span>
                          <code className={styles.sku}>{line.sku}</code>
                        </div>
                      </div>
                    </td>
                    <td className={styles.cellQuantity} data-label="Cantidad">
                      {line.quantity}
                    </td>
                    <td className={styles.cellPrice} data-label="Precio sin IVA">
                      {formatEuro(line.unitPrice)}
                    </td>
                    <td className={styles.cellTax} data-label="IVA">
                      {line.taxRate} %
                    </td>
                    <td
                      className={`${styles.cellTotal} ${styles.alignRight} ${styles.lineTotal}`}
                      data-label="Total"
                    >
                      {formatEuro(priceWithTax(line.unitPrice * line.quantity, line.taxRate))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className={styles.summary}>
            <dt>Subtotal sin IVA</dt>
            <dd>{formatEuro(subtotal)}</dd>
            <dt>IVA</dt>
            <dd>{formatEuro(vat)}</dd>
            <dt>Envío (IVA incluido)</dt>
            <dd>{formatEuro(order.shippingCost)}</dd>
            <dt className={styles.total}>Total</dt>
            <dd className={`${styles.total} ${styles.totalAmount}`}>{formatEuro(order.total)}</dd>
          </dl>

          <p className={styles.notice}>
            Los precios son los del momento de la compra. Si el producto cambia de precio, este
            pedido no cambia.
          </p>
        </section>

        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="order-customer">
            <h2 id="order-customer" className={styles.cardTitle}>
              Cliente
            </h2>
            <dl className={styles.details}>
              <dt>Nombre</dt>
              <dd>{order.customer.name}</dd>
              <dt>Email</dt>
              <dd>{order.customer.email}</dd>
              <dt>Teléfono</dt>
              <dd>{order.customer.phone}</dd>
            </dl>
          </section>

          <section className={styles.card} aria-labelledby="order-address">
            <h2 id="order-address" className={styles.cardTitle}>
              Dirección de entrega
            </h2>
            <dl className={styles.details}>
              <dt>Recibe</dt>
              <dd>{order.address.fullName}</dd>
              <dt>Teléfono</dt>
              <dd>{order.address.phone}</dd>
              <dt>Dirección</dt>
              <dd>{order.address.street}</dd>
              <dt>Ciudad</dt>
              <dd>
                {order.address.postalCode} {order.address.city}
                {order.address.province ? ` (${order.address.province})` : ""}
              </dd>
              <dt>País</dt>
              <dd>{COUNTRY_NAMES[order.address.country] ?? order.address.country}</dd>
            </dl>
          </section>

          {/* key: when the status changes, the card starts again with the new options */}
          <OrderStatusCard key={order.status} orderId={order.id} status={order.status} />
        </div>
      </div>
    </section>
  );
}
