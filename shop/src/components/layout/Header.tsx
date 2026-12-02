import { Link, NavLink } from "react-router";
import { useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import logo from "../../assets/images/logo.png";
import userIcon from "../../assets/icons/user.svg";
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
  const loggedIn = useAppSelector((state) => state.auth.token !== null);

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
      </nav>

      <div className={styles.icons}>
        <Link
          to={loggedIn ? "/my-orders" : "/login"}
          aria-label={loggedIn ? "Mis pedidos" : "Entrar"}
        >
          <img src={userIcon} alt="" />
        </Link>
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
