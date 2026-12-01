import { Link } from "react-router";
import { useEffect, useState } from "react";
import { ORDERS_PAGE_LIMIT } from "../../app/app";
import { Pagination } from "../../components/Pagination/Pagination";
import table from "../../components/Table/Table.module.css";
import { formatEuro } from "../../lib/money";
import { type OrderStatus, useGetAdminOrderCountsQuery, useGetAdminOrdersQuery } from "./ordersApi";
import styles from "./OrdersPage.module.css";

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const STATUS_TAB_CLASSES: Record<OrderStatus, string> = {
  PENDING: styles.tabPending,
  SHIPPED: styles.tabShipped,
  DELIVERED: styles.tabDelivered,
  CANCELLED: styles.tabCancelled,
};

// The badge colors are shared by every list page (components/Table)
const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING: table.badgeWarning,
  SHIPPED: table.badgeInfo,
  DELIVERED: table.badgeSuccess,
  CANCELLED: table.badgeDanger,
};

const STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[];
const COLUMNS = ["Pedido", "Cliente", "Fecha", "Productos", "Total", "Estado", "Acciones"];
const MAX_THUMBS = 2;

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString("es-ES");
}

function formatTime(isoDate: string) {
  return new Date(isoDate).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

export function OrdersPage() {
  const [status, setStatus] = useState<OrderStatus | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearch]);

  function handleStatusChange(newStatus: OrderStatus | undefined) {
    setStatus(newStatus);
    setPage(1);
  }

  function handleDateChange(setDate: (value: string) => void, value: string) {
    setDate(value);
    setPage(1);
  }

  const filters = {
    search: debouncedSearch || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  // "YYYY-MM-DD" texts compare like dates: "2026-11-20" > "2026-11-10"
  const datesInverted = from !== "" && to !== "" && from > to;
  // Any filter on: an empty list means "nothing with these filters", not "no orders at all"
  const hasFilters = status !== undefined || debouncedSearch !== "" || from !== "" || to !== "";

  // One request for every tab (instead of one per tab)
  const { currentData: counts } = useGetAdminOrderCountsQuery(filters, { skip: datesInverted });
  // "Todos" is the sum of the 4 statuses
  const allCount = counts
    ? Object.values(counts).reduce((sum, count) => sum + count, 0)
    : undefined;

  const { currentData, isFetching, isError } = useGetAdminOrdersQuery(
    {
      status,
      ...filters,
      page,
      limit: ORDERS_PAGE_LIMIT,
    },
    { skip: datesInverted },
  );

  const orders = currentData?.items;
  const total = currentData?.total ?? 0;
  const totalPages = currentData?.totalPages ?? 1;
  const firstShown = (page - 1) * ORDERS_PAGE_LIMIT + 1;

  return (
    <section className={styles.orders}>
      <div className={table.pageHeader}>
        <div>
          <h1 className={table.title}>Pedidos</h1>
          <p className={table.subtitle}>
            Gestiona los pedidos de los clientes, revisa los productos y consulta su estado.
          </p>
        </div>

        <div className={styles.filters}>
          <div className={`${table.search} ${styles.search}`}>
            <svg className={table.searchIcon} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              type="search"
              className={table.searchInput}
              aria-label="Buscar por pedido, cliente o producto"
              placeholder="Buscar pedido, cliente o producto..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className={styles.dates}>
            <svg className={table.searchIcon} viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" />
            </svg>
            <input
              type="date"
              className={`${table.searchInput} ${styles.dateInput}`}
              aria-label="Desde"
              value={from}
              max={to || undefined}
              onClick={(event) => event.currentTarget.showPicker?.()}
              onChange={(event) => handleDateChange(setFrom, event.target.value)}
            />
            <span aria-hidden="true">-</span>
            <input
              type="date"
              className={`${table.searchInput} ${styles.dateInput}`}
              aria-label="Hasta"
              value={to}
              min={from || undefined}
              onClick={(event) => event.currentTarget.showPicker?.()}
              onChange={(event) => handleDateChange(setTo, event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className={styles.tabs}>
        <button
          type="button"
          className={`${styles.tab} ${status === undefined ? styles.tabActive : ""}`}
          aria-pressed={status === undefined}
          onClick={() => handleStatusChange(undefined)}
        >
          Todos
          {allCount !== undefined && <span className={styles.tabCount}>{allCount}</span>}
        </button>

        {STATUSES.map((option) => (
          <button
            key={option}
            type="button"
            className={`${styles.tab} ${STATUS_TAB_CLASSES[option]} ${
              status === option ? styles.tabActive : ""
            }`}
            aria-pressed={status === option}
            onClick={() => handleStatusChange(option)}
          >
            {STATUS_LABELS[option]}
            {counts && <span className={styles.tabCount}>{counts[option]}</span>}
          </button>
        ))}
      </div>

      {datesInverted && (
        <p className={`${styles.feedback} ${styles.feedbackError}`} role="alert">
          La fecha «Desde» no puede ser posterior a «Hasta».
        </p>
      )}

      {isFetching && <p className={styles.feedback}>Cargando...</p>}
      {isError && (
        <p className={`${styles.feedback} ${styles.feedbackError}`}>
          No se han podido cargar los pedidos.
        </p>
      )}

      {orders?.length === 0 && (
        <p className={styles.feedback}>
          {hasFilters ? "No hay pedidos con estos filtros" : "Todavía no hay pedidos"}
        </p>
      )}

      {orders && orders.length > 0 && (
        <>
          <div className={table.tableWrapper}>
            <table className={table.table}>
              <thead className={table.tableHead}>
                <tr className={table.row}>
                  {COLUMNS.map((column) => (
                    <th key={column} scope="col" className={table.headerCell}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={table.tableBody}>
                {orders.map((order) => (
                  <tr key={order.id} className={`${table.row} ${styles.orderRow}`}>
                    <td className={`${table.cell} ${styles.cellId}`} title={order.id}>
                      #{order.id.slice(-6)}
                    </td>

                    <td className={`${table.cell} ${styles.cellCustomer}`}>
                      <div className={styles.customerName}>{order.customerName}</div>
                      <div className={styles.customerEmail}>{order.customerEmail}</div>
                    </td>

                    <td className={`${table.cell} ${styles.cellDate}`}>
                      <div className={styles.date}>{formatDate(order.orderDate)}</div>
                      <div className={styles.time}>{formatTime(order.orderDate)}</div>
                    </td>

                    <td className={`${table.cell} ${styles.cellProducts}`}>
                      <div className={styles.products}>
                        <div className={styles.thumbs}>
                          {order.products
                            .slice(0, MAX_THUMBS)
                            .map((product) =>
                              product.imageUrl ? (
                                <img
                                  key={product.id}
                                  src={product.imageUrl}
                                  alt={product.name}
                                  title={`${product.name} (x${product.quantity})`}
                                  className={styles.thumb}
                                />
                              ) : null,
                            )}
                          {order.products.length > MAX_THUMBS && (
                            <span className={`${styles.thumb} ${styles.thumbMore}`}>
                              +{order.products.length - MAX_THUMBS}
                            </span>
                          )}
                        </div>
                        <span className={styles.productsCount}>
                          {order.products.length}{" "}
                          {order.products.length === 1 ? "producto" : "productos"}
                        </span>
                      </div>
                    </td>

                    <td className={`${table.cell} ${styles.cellTotal}`}>
                      {formatEuro(order.total)}
                    </td>

                    <td className={`${table.cell} ${styles.cellStatus}`}>
                      <span className={`${table.badge} ${STATUS_BADGE_CLASSES[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className={`${table.cell} ${styles.cellActions}`}>
                      <Link to={`/orders/${order.id}`} className={styles.detailsButton}>
                        Ver detalles
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.footer}>
            <span>
              Mostrando {firstShown}–{firstShown + orders.length - 1} de {total}{" "}
              {total === 1 ? "pedido" : "pedidos"}
            </span>

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </section>
  );
}
