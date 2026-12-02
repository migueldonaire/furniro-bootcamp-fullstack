import { useEffect, useState } from "react";
import {
  type AdminUser,
  type UserRole,
  type UserStatus,
  useGetAdminUsersQuery,
} from "./customersApi";
import styles from "./CustomersPage.module.css";

const STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Activo",
  PENDING: "Pendiente",
  INACTIVE: "Inactivo",
};

const STATUS_FILTER_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Activos",
  PENDING: "Pendientes",
  INACTIVE: "Inactivos",
};

const STATUS_BADGE_CLASSES: Record<UserStatus, string> = {
  ACTIVE: styles.badgeActive,
  PENDING: styles.badgePending,
  INACTIVE: styles.badgeInactive,
};

const ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: "Cliente",
  ADMIN: "Administrador",
};

const COLUMNS = ["Nombre", "Email", "Teléfono", "Rol", "Estado"];
const SEARCH_DELAY_MS = 400;

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function initials(user: AdminUser) {
  return `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

export function CustomersPage() {
  const [status, setStatus] = useState<UserStatus | "">("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  // Ask the API only when the admin stops typing, not on every key
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText]);

  const {
    data: users,
    isLoading,
    isError,
  } = useGetAdminUsersQuery({
    status: status || undefined,
    search: search || undefined,
  });

  return (
    <section className={styles.customers}>
      <header className={styles.header}>
        <h1 className={styles.title}>Clientes</h1>
        <p className={styles.subtitle}>Consulta las cuentas de la tienda, su rol y su estado.</p>
      </header>

      <div className={styles.filters}>
        <div className={styles.search}>
          <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            className={styles.searchInput}
            aria-label="Buscar por nombre o email"
            placeholder="Buscar por nombre o email…"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>

        <label htmlFor="customers-status" className={styles.visuallyHidden}>
          Estado
        </label>
        <select
          id="customers-status"
          className={styles.statusFilter}
          value={status}
          onChange={(event) => setStatus(event.target.value as UserStatus | "")}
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

      {users && users.length > 0 && (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead className={styles.tableHead}>
              <tr className={styles.tableRow}>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className={styles.tableHeader}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {users.map((user) => (
                <tr key={user.id} className={styles.tableRow}>
                  <td className={`${styles.tableCell} ${styles.cellCustomer}`}>
                    <span className={styles.avatar} aria-hidden="true">
                      {initials(user)}
                    </span>
                    <div className={styles.customerText}>
                      <div className={styles.customerName}>
                        {user.name} {user.lastName}
                      </div>
                      <div className={styles.joined}>Alta {formatDate(user.createdAt)}</div>
                    </div>
                  </td>
                  <td className={`${styles.tableCell} ${styles.cellEmail}`}>{user.email}</td>
                  <td className={`${styles.tableCell} ${styles.cellPhone}`}>{user.phone}</td>
                  <td className={`${styles.tableCell} ${styles.cellRole}`}>
                    {ROLE_LABELS[user.role]}
                  </td>
                  <td className={`${styles.tableCell} ${styles.cellStatus}`}>
                    <span className={`${styles.badge} ${STATUS_BADGE_CLASSES[user.status]}`}>
                      {STATUS_LABELS[user.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
