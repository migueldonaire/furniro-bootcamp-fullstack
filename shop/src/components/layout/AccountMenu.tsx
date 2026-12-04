import { NavLink } from "react-router";
import bellIcon from "../../assets/icons/bell.svg";
import boxIcon from "../../assets/icons/box.svg";
import lockIcon from "../../assets/icons/lock.svg";
import logOutIcon from "../../assets/icons/log-out.svg";
import userIcon from "../../assets/icons/user.svg";
import { useAccountSession } from "../../features/auth/useAccountSession";
import styles from "./AccountMenu.module.css";

export function AccountMenu() {
  const { isSignedIn, user, signOut } = useAccountSession();

  return (
    <aside className={styles.menu} aria-label="Mi cuenta">
      {user && (
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {user.name.charAt(0)}
            {user.lastName.charAt(0)}
          </span>
          <div className={styles.user}>
            <strong>
              {user.name} {user.lastName}
            </strong>
            <span>{user.email}</span>
          </div>
        </div>
      )}
      <nav aria-label="Menú de cuenta">
        <ul className={styles.links}>
          <li>
            <button type="button" className={styles.item} disabled>
              <img src={userIcon} alt="" /> Mi perfil
            </button>
          </li>
          <li>
            <NavLink
              to="/my-orders"
              className={({ isActive }) =>
                isActive ? `${styles.item} ${styles.active}` : styles.item
              }
            >
              <img src={boxIcon} alt="" /> Mis pedidos
            </NavLink>
          </li>
          <li className={styles.divider}>
            <button type="button" className={styles.item} disabled>
              <img src={lockIcon} alt="" /> Cambiar contraseña
            </button>
          </li>
          <li>
            <button type="button" className={styles.item} disabled>
              <img src={bellIcon} alt="" /> Notificaciones
            </button>
          </li>
          {isSignedIn && (
            <li className={styles.divider}>
              <button type="button" className={styles.item} onClick={signOut}>
                <img src={logOutIcon} alt="" /> Cerrar sesión
              </button>
            </li>
          )}
        </ul>
      </nav>
    </aside>
  );
}
