import { Link, NavLink } from "react-router";
import { useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import { useAccountSession } from "../../features/auth/useAccountSession";
import logo from "../../assets/images/logo.png";
import searchIcon from "../../assets/icons/search.svg";
import heartIcon from "../../assets/icons/heart.svg";
import cartIcon from "../../assets/icons/cart.svg";
import styles from "./Header.module.css";

const menu = [
  { label: "Inicio", to: "/" },
  { label: "Tienda", to: "/" },
  { label: "Sobre nosotros", to: "/" },
  { label: "Contacto", to: "/" },
];

export function Header() {
  const cartCount = useAppSelector(selectCartCount);
  const { isSignedIn, user, signOut } = useAccountSession();

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>
        <img src={logo} alt="" />
        Furniro
      </Link>

      <nav className={styles.menu}>
        {menu.map((item) => (
          <NavLink key={item.label} to={item.to}>
            {item.label}
          </NavLink>
        ))}
        <NavLink to="/cart">Carrito{cartCount > 0 ? ` (${cartCount})` : ""}</NavLink>
        <NavLink to="/my-orders">Mis pedidos</NavLink>
        {isSignedIn ? (
          <>
            {user && <span>Hola, {user.name}</span>}
            <button type="button" onClick={signOut}>
              Cerrar sesión
            </button>
          </>
        ) : (
          <NavLink to="/login">Iniciar sesión</NavLink>
        )}
      </nav>

      <div className={styles.icons}>
        <button type="button" aria-label="Buscar">
          <img src={searchIcon} alt="" />
        </button>
        <button type="button" aria-label="Favoritos">
          <img src={heartIcon} alt="" />
        </button>
        <Link to="/cart" aria-label="Carrito" className={styles.cart}>
          <img src={cartIcon} alt="" />
          {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
        </Link>
      </div>
    </header>
  );
}
