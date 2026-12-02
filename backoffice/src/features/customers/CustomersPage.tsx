import { Pagination } from "@furniro/ui";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { CUSTOMERS_PAGE_LIMIT } from "../../app/app";
import table from "../../components/Table/Table.module.css";
import { formatDate } from "../../lib/dates";
import { formatEuro } from "../../lib/money";
import { plural } from "../../lib/text";
import { ROLE_LABELS, USER_STATUS_BADGES, USER_STATUS_LABELS, initials } from "./customerFormat";
import { type UserStatus, useGetAdminUsersQuery } from "./customersApi";
import styles from "./CustomersPage.module.css";

const STATUS_FILTER_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Activos",
  PENDING: "Pendientes",
  INACTIVE: "Inactivos",
};

const COLUMNS = ["Nombre", "Email", "Teléfono", "Rol", "Pedidos", "Total gastado", "Estado"];
const SEARCH_DELAY_MS = 400;

export function CustomersPage() {
  const [status, setStatus] = useState<UserStatus | "">("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Ask the API only when the admin stops typing, not on every key
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === search) return;

    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  function handleStatusChange(newStatus: UserStatus | "") {
    setStatus(newStatus);
    setPage(1);
  }

  const { data, isLoading, isError } = useGetAdminUsersQuery({
    status: status || undefined,
    search: search || undefined,
    page,
    limit: CUSTOMERS_PAGE_LIMIT,
  });

  const users = data?.items;
  const firstShown = (page - 1) * CUSTOMERS_PAGE_LIMIT + 1;

  return (
    <section className={styles.customers}>
      <header className={table.pageHeader}>
        <div>
          <h1 className={table.title}>Clientes</h1>
          <p className={table.subtitle}>Consulta las cuentas de la tienda, su rol y su estado.</p>
        </div>
      </header>

      <div className={styles.filters}>
        <div className={`${table.search} ${styles.search}`}>
          <svg className={table.searchIcon} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            className={table.searchInput}
            aria-label="Buscar por nombre o email"
            placeholder="Buscar por nombre o email…"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>

        <label htmlFor="customers-status" className="visuallyHidden">
          Estado
        </label>
        <select
          id="customers-status"
          className={styles.statusFilter}
          value={status}
          onChange={(event) => handleStatusChange(event.target.value as UserStatus | "")}
        >
          <option value="">Todos los estados</option>
          {(Object.keys(STATUS_FILTER_LABELS) as UserStatus[]).map((option) => (
            <option key={option} value={option}>
              {STATUS_FILTER_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <p className={styles.feedback}>Cargando...</p>}

      {isError && (
        <p className={`${styles.feedback} ${styles.feedbackError}`} role="alert">
          No se han podido cargar los clientes
        </p>
      )}

      {users?.length === 0 && <p className={styles.feedback}>No hay clientes con esos filtros</p>}

      {data && users && users.length > 0 && (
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
                {users.map((user) => (
                  <tr key={user.id} className={`${table.row} ${styles.customerRow}`}>
                    <td className={`${table.cell} ${styles.cellCustomer}`}>
                      <span className={styles.avatar} aria-hidden="true">
                        {initials(user)}
                      </span>
                      <div className={styles.customerText}>
                        <Link to={`/customers/${user.id}`} className={styles.customerName}>
                          {user.name} {user.lastName}
                        </Link>
                        <div className={styles.joined}>Alta {formatDate(user.createdAt)}</div>
                      </div>
                    </td>
                    <td className={`${table.cell} ${styles.cellEmail}`}>{user.email}</td>
                    <td className={`${table.cell} ${styles.cellPhone}`}>{user.phone}</td>
                    <td className={`${table.cell} ${styles.cellRole}`}>{ROLE_LABELS[user.role]}</td>
                    <td className={`${table.cell} ${styles.cellOrders}`}>
                      <span className={styles.mobileLabel}>Pedidos: </span>
                      {user.ordersCount}
                    </td>
                    <td className={`${table.cell} ${styles.cellSpent}`}>
                      <span className={styles.mobileLabel}>Gastado: </span>
                      {formatEuro(user.totalSpent)}
                    </td>
                    <td className={`${table.cell} ${styles.cellStatus}`}>
                      <span className={`${table.badge} ${USER_STATUS_BADGES[user.status]}`}>
                        {USER_STATUS_LABELS[user.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.footer}>
            <span>
              Mostrando {firstShown}–{firstShown + users.length - 1} de{" "}
              {plural(data.total, "cliente", "clientes")}
            </span>

            <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </section>
  );
}
