import { useState } from "react";
import { Link, useParams } from "react-router";
import table from "../../components/Table/Table.module.css";
import { isNotFoundError } from "../../lib/apiErrors";
import { countryName } from "../../lib/countries";
import { formatDate, formatTime } from "../../lib/dates";
import { formatEuro } from "../../lib/money";
import { plural } from "../../lib/text";
import { ORDER_STATUS_BADGES, ORDER_STATUS_LABELS } from "../orders/orderStatus";
import { ROLE_LABELS, USER_STATUS_BADGES, USER_STATUS_LABELS, initials } from "./customerFormat";
import { type UserStatus, useGetAdminUserQuery, useUpdateUserStatusMutation } from "./customersApi";
import styles from "./CustomerPage.module.css";

const ORDER_COLUMNS = ["Pedido", "Fecha", "Productos", "Total", "Estado"];

function getErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const { message } = error.data as { message?: string };
    if (message) {
      return message;
    }
  }
  return "No se ha podido cambiar el estado";
}

type UserStatusButtonProps = { userId: string; status: UserStatus };

// Active → "Desactivar cuenta". Pending or inactive → "Activar cuenta".
// The API decides if the change is allowed (an admin cannot deactivate themselves)
function UserStatusButton({ userId, status }: Readonly<UserStatusButtonProps>) {
  const [errorMessage, setErrorMessage] = useState<string>();
  const [updateUserStatus, { isLoading }] = useUpdateUserStatusMutation();
  const isActive = status === "ACTIVE";

  async function toggle() {
    setErrorMessage(undefined);
    try {
      await updateUserStatus({ id: userId, status: isActive ? "INACTIVE" : "ACTIVE" }).unwrap();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <div className={styles.statusAction}>
      <button
        type="button"
        className={isActive ? styles.deactivateButton : styles.activateButton}
        disabled={isLoading}
        onClick={() => void toggle()}
      >
        {isActive ? "Desactivar cuenta" : "Activar cuenta"}
      </button>
      {errorMessage && (
        <p className={styles.statusError} role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export function CustomerPage() {
  const { userId = "" } = useParams();
  const {
    data: user,
    isLoading,
    isError,
    error,
  } = useGetAdminUserQuery(userId, {
    skip: !userId,
  });

  if (isLoading) {
    return <p className={styles.feedback}>Cargando...</p>;
  }

  if (isError && !isNotFoundError(error)) {
    return (
      <section className={styles.page}>
        <p className={styles.feedback} role="alert">
          No se ha podido cargar el cliente
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className={styles.page}>
        <h1 className={styles.title}>Usuario no encontrado</h1>
        <Link to="/customers" className={styles.backLink}>
          ← Volver a clientes
        </Link>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <Link to="/customers" className={styles.backLink}>
        ← Volver a clientes
      </Link>

      <header className={`${styles.card} ${styles.summary}`}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(user)}
          </span>
          <div>
            <div className={styles.nameRow}>
              <h1 className={styles.title}>
                {user.name} {user.lastName}
              </h1>
              <span className={`${table.badge} ${USER_STATUS_BADGES[user.status]}`}>
                {USER_STATUS_LABELS[user.status]}
              </span>
            </div>
            <p className={styles.muted}>{user.email}</p>
            <p className={styles.muted}>Cliente desde {formatDate(user.createdAt)}</p>
            <UserStatusButton userId={user.id} status={user.status} />
          </div>
        </div>

        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt className={styles.statLabel}>Pedidos</dt>
            <dd className={styles.statValue}>{plural(user.ordersCount, "pedido", "pedidos")}</dd>
          </div>
          <div className={styles.stat}>
            <dt className={styles.statLabel}>Total gastado</dt>
            <dd className={styles.statValue}>{formatEuro(user.totalSpent)}</dd>
          </div>
        </dl>
      </header>

      <div className={styles.layout}>
        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="customer-personal">
            <h2 id="customer-personal" className={styles.cardTitle}>
              Datos personales
            </h2>
            <dl className={styles.details}>
              <dt>Nombre</dt>
              <dd>
                {user.name} {user.lastName}
              </dd>
              <dt>Email</dt>
              <dd>{user.email}</dd>
              <dt>Teléfono</dt>
              <dd>{user.phone}</dd>
              <dt>Rol</dt>
              <dd>{ROLE_LABELS[user.role]}</dd>
            </dl>
          </section>

          <section className={styles.card} aria-labelledby="customer-address">
            <h2 id="customer-address" className={styles.cardTitle}>
              Dirección habitual
            </h2>
            {user.address ? (
              <dl className={styles.details}>
                <dt>Calle</dt>
                <dd>{user.address.street}</dd>
                <dt>Ciudad</dt>
                <dd>
                  {user.address.postalCode} {user.address.city}
                  {user.address.province ? ` (${user.address.province})` : ""}
                </dd>
                <dt>País</dt>
                <dd>{countryName(user.address.country)}</dd>
              </dl>
            ) : (
              <p className={styles.muted}>Sin dirección habitual</p>
            )}
          </section>
        </div>

        <section className={styles.card} aria-labelledby="customer-orders">
          <h2 id="customer-orders" className={styles.cardTitle}>
            Historial de pedidos
          </h2>

          {user.orders.length === 0 ? (
            <p className={styles.muted}>Este cliente todavía no tiene pedidos</p>
          ) : (
            <div className={table.tableWrapper}>
              <table className={table.table}>
                <thead className={table.tableHead}>
                  <tr className={table.row}>
                    {ORDER_COLUMNS.map((column) => (
                      <th key={column} scope="col" className={table.headerCell}>
                        {column}
                      </th>
                    ))}
                    <th scope="col" className={table.headerCell}>
                      <span className="visuallyHidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className={table.tableBody}>
                  {user.orders.map((order) => (
                    <tr key={order.id} className={`${table.row} ${styles.orderRow}`}>
                      <td className={`${table.cell} ${styles.cellId}`} title={order.id}>
                        #{order.id.slice(-6)}
                      </td>
                      <td className={`${table.cell} ${styles.cellDate}`}>
                        <div className={styles.dateTime}>
                          <span>{formatDate(order.orderDate)}</span>
                          <span className={styles.time}>{formatTime(order.orderDate)}</span>
                        </div>
                      </td>
                      <td className={`${table.cell} ${styles.cellProducts}`}>
                        {plural(order.productsCount, "producto", "productos")}
                      </td>
                      <td className={`${table.cell} ${styles.cellTotal}`}>
                        {formatEuro(order.total)}
                      </td>
                      <td className={`${table.cell} ${styles.cellStatus}`}>
                        <span className={`${table.badge} ${ORDER_STATUS_BADGES[order.status]}`}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </td>
                      <td className={`${table.cell} ${styles.cellView}`}>
                        <Link to={`/orders/${order.id}`} className={styles.viewButton}>
                          Ver pedido
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
