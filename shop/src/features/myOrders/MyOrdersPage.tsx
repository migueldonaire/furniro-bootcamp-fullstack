import { Pagination } from "@furniro/ui";
import { useState } from "react";
import { Link } from "react-router";
import { AccountMenu } from "../../components/layout/AccountMenu";
import { HeaderBreadcrumb } from "../../components/layout/Header-BreadCrumb";
import { formatEuro } from "../../lib/money";
import { useGetMyOrdersQuery } from "./myOrdersApi";
import styles from "./MyOrdersPage.module.css";

const dateFormatter = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });
const breadcrumbs = [{ label: "Inicio", to: "/" }, { label: "Mis pedidos" }];
const statusLabels = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};
const ordersPerPage = 6;

export function MyOrdersPage() {
  const { currentData: orders, isFetching, isError } = useGetMyOrdersQuery();
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil((orders?.length ?? 0) / ordersPerPage);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const firstOrderIndex = (currentPage - 1) * ordersPerPage;

  return (
    <div className={styles.page}>
      <HeaderBreadcrumb title="Mis pedidos" breadcrumbs={breadcrumbs} />
      <div className={styles.layout}>
        <AccountMenu />
        <section className={styles.content}>
          <p className={styles.title} aria-hidden="true">
            Mis pedidos
          </p>
          <p className={styles.description}>Aquí puedes ver tus pedidos y su estado.</p>
          {isError ? (
            <p className={`${styles.message} ${styles.error}`} role="alert">
              No se pudieron cargar tus pedidos.
            </p>
          ) : isFetching && !orders ? (
            <output className={styles.message}>Cargando pedidos…</output>
          ) : orders?.length ? (
            <>
              <div className={styles.orders}>
                <table className={styles.table} role="table" aria-label="Pedidos">
                  <thead className={styles.tableHeading} role="rowgroup">
                    <tr role="row">
                      <th scope="col">Pedido</th>
                      <th scope="col">Fecha</th>
                      <th scope="col">Total</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {orders.slice(firstOrderIndex, firstOrderIndex + ordersPerPage).map((order) => {
                      const reference = `#${order.id.slice(-8)}`;
                      return (
                        <tr key={order.id} role="row">
                          <th scope="row" role="rowheader" title={order.id}>
                            <span className={styles.cardLabel} aria-hidden="true">
                              Pedido
                            </span>
                            {reference}
                          </th>
                          <td role="cell">
                            <span className={styles.cardLabel} aria-hidden="true">
                              Fecha
                            </span>
                            <time dateTime={order.orderDate}>
                              {dateFormatter.format(new Date(order.orderDate))}
                            </time>
                          </td>
                          <td role="cell" className={styles.amount}>
                            <span className={styles.cardLabel} aria-hidden="true">
                              Total
                            </span>
                            {formatEuro(order.total)}
                          </td>
                          <td role="cell">
                            <span className={styles.cardLabel} aria-hidden="true">
                              Estado
                            </span>
                            <span className={styles.badge} data-status={order.status}>
                              {statusLabels[order.status]}
                            </span>
                          </td>
                          <td role="cell" className={styles.cardWide}>
                            <Link
                              className={styles.details}
                              to={`/my-orders/${order.id}`}
                              aria-label={`Ver detalle del pedido ${reference}`}
                            >
                              Ver detalle
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
                previousLabel="Anterior"
                nextLabel="Siguiente"
                className={styles.pagination}
              />
            </>
          ) : (
            <p className={styles.message}>Todavía no has hecho ningún pedido</p>
          )}
        </section>
      </div>
    </div>
  );
}
