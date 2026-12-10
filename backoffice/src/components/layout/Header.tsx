import { NavLink, useNavigate } from "react-router";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useGetMeQuery } from "../../features/auth/authApi";
import { loggedOut } from "../../features/auth/authSlice";
import logo from "../../assets/images/logo.png";
import logOutIcon from "../../assets/icons/log-out.svg";
import styles from "./Header.module.css";

const menu = [
  { label: "Productos", to: "/products" },
  { label: "Pedidos", to: "/orders" },
  { label: "Clientes", to: "/customers" },
];

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const token = useAppSelector((state) => state.auth.token);
  const { data: user } = useGetMeQuery(undefined, { skip: !token });

  function handleLogout() {
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
    navigate("/login");
  }

  return (
    <header className={styles.header}>
      <NavLink to="/products" className={styles.brand}>
        <img src={logo} alt="" />
        Furniro <span className={styles.tag}>Backoffice</span>
      </NavLink>

      {token && (
        <>
          <nav className={styles.menu}>
            {menu.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? styles.active : undefined)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.user}>
            {user && (
              <>
                <span className={styles.initials} aria-hidden="true">
                  {user.name.charAt(0)}
                  {user.lastName.charAt(0)}
                </span>
                <div className={styles.name}>
                  <strong>
                    {user.name} {user.lastName}
                  </strong>
                  <span>Administrador</span>
                </div>
              </>
            )}
            <button type="button" className={styles.logout} onClick={handleLogout}>
              <img src={logOutIcon} alt="" /> Cerrar sesión
            </button>
          </div>
        </>
      )}
    </header>
  );
}
