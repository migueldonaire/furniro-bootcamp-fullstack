import { skipToken } from "@reduxjs/toolkit/query";
import { Link, useParams } from "react-router";
import boxIcon from "../../assets/icons/box.svg";
import truckIcon from "../../assets/icons/truck.svg";
import userIcon from "../../assets/icons/user.svg";
import { AccountMenu } from "../../components/layout/AccountMenu";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useGetMyOrderQuery } from "./myOrdersApi";
import { orderDateFormatter, orderStatusLabels } from "./orderPresentation";
import styles from "./MyOrderPage.module.css";

export function MyOrderPage() {
  const { orderId } = useParams();
  const { currentData: order, error, isFetching } = useGetMyOrderQuery(orderId ?? skipToken);
  const notFound = error && "status" in error && (error.status === 404 || error.status === 400);

  return (
    <section className={styles.page}>
      <AccountMenu />
      <div className={styles.content}>
        <nav className={styles.breadcrumb} aria-label="Ruta de navegación">
          <Link to="/my-orders">Mis pedidos</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Detalle del pedido</span>
        </nav>
        <div className={styles.heading}>
          <h1>Detalle de mi pedido</h1>
          {order && !error && (
            <span className={styles.status} data-status={order.status}>
              {orderStatusLabels[order.status]}
            </span>
          )}
          <Link className={styles.back} to="/my-orders">
            <span aria-hidden="true">←</span> Volver a mis pedidos
          </Link>
        </div>
        {error || !orderId ? (
          <p className={styles.message} role="alert">
            {notFound || !orderId ? "Pedido no encontrado" : "No se pudo cargar el pedido."}
          </p>
        ) : isFetching && !order ? (
          <output className={styles.message}>Cargando pedido…</output>
        ) : order ? (
          <>
            <div className={styles.metadata}>
              <p>
                Fecha:{" "}
                <time dateTime={order.orderDate}>
                  {orderDateFormatter.format(new Date(order.orderDate))}
                </time>
              </p>
              <p>
                N.º de pedido: <span title={order.id}>#{order.id.slice(-8)}</span>
              </p>
            </div>
            <div className={styles.columns}>
              <section className={styles.panel} aria-labelledby="order-products-title">
                <h2 id="order-products-title">
                  <img src={boxIcon} alt="" /> Productos del pedido
                </h2>
                <table className={styles.lines} role="table" aria-labelledby="order-products-title">
                  <thead className={styles.lineHead} role="rowgroup">
                    <tr role="row">
                      <th scope="col">Producto</th>
                      <th scope="col">SKU</th>
                      <th scope="col">Cantidad</th>
                      <th scope="col">Precio sin IVA</th>
                      <th scope="col">IVA</th>
                      <th scope="col">Total línea</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {order.lines.map((line) => (
                      <tr key={line.id} role="row">
                        <th className={styles.productName} scope="row" role="rowheader">
                          <div className={styles.product}>
                            <img
                              className={line.imageUrl ? styles.thumbnail : styles.placeholderIcon}
                              src={line.imageUrl ?? boxIcon}
                              alt={line.imageUrl ? `Foto de ${line.productName}` : ""}
                              width={56}
                              height={56}
                            />
                            <span>{line.productName}</span>
                          </div>
                        </th>
                        <td role="cell">
                          <span className={styles.cellLabel} aria-hidden="true">
                            SKU
                          </span>
                          <code>{line.sku}</code>
                        </td>
                        <td role="cell">
                          <span className={styles.cellLabel} aria-hidden="true">
                            Cantidad
                          </span>
                          {line.quantity}
                        </td>
                        <td role="cell">
                          <span className={styles.cellLabel} aria-hidden="true">
                            Precio sin IVA
                          </span>
                          {formatEuro(line.unitPrice)}
                        </td>
                        <td role="cell">
                          <span className={styles.cellLabel} aria-hidden="true">
                            IVA
                          </span>
                          {line.taxRate} %
                        </td>
                        <td role="cell">
                          <span className={styles.cellLabel} aria-hidden="true">
                            Total línea
                          </span>
                          {formatEuro(priceWithTax(line.unitPrice * line.quantity, line.taxRate))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <dl className={styles.summary}>
                  <dt>Subtotal</dt>
                  <dd>{formatEuro(order.subtotal)}</dd>
                  <dt>IVA</dt>
                  <dd>{formatEuro(order.vat)}</dd>
                  <dt>Envío</dt>
                  <dd>{formatEuro(order.shippingCost)}</dd>
                  <dt className={styles.total}>Total</dt>
                  <dd className={styles.total}>{formatEuro(order.total)}</dd>
                </dl>
                <p className={styles.note}>Los precios corresponden al momento de la compra.</p>
              </section>
              <div className={styles.sidePanels}>
                <section className={styles.panel} aria-labelledby="order-customer-title">
                  <h2 id="order-customer-title">
                    <img src={userIcon} alt="" /> Cliente
                  </h2>
                  <dl className={styles.address}>
                    <dt>Nombre</dt>
                    <dd>{order.customer.fullName}</dd>
                    <dt>Email</dt>
                    <dd>{order.customer.email}</dd>
                    <dt>Teléfono</dt>
                    <dd>{order.customer.phone}</dd>
                  </dl>
                </section>
                <section className={styles.panel} aria-labelledby="order-address-title">
                  <h2 id="order-address-title">
                    <img src={truckIcon} alt="" /> Dirección de entrega
                  </h2>
                  <dl className={styles.address}>
                    <dt>Recibe</dt>
                    <dd>{order.address.fullName}</dd>
                    <dt>Teléfono</dt>
                    <dd>{order.address.phone}</dd>
                    <dt>Dirección</dt>
                    <dd>
                      {order.address.street}
                      <br />
                      {order.address.postalCode} {order.address.city}
                      {order.address.province && `, ${order.address.province}`}
                    </dd>
                    <dt>País</dt>
                    <dd>{order.address.country}</dd>
                  </dl>
                </section>
                <section className={styles.panel} aria-labelledby="order-status-title">
                  <h2 id="order-status-title">
                    <img src={truckIcon} alt="" /> Estado del pedido
                  </h2>
                  <dl className={styles.address}>
                    <dt>Estado actual</dt>
                    <dd>
                      <span className={styles.status} data-status={order.status}>
                        {orderStatusLabels[order.status]}
                      </span>
                    </dd>
                  </dl>
                </section>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
