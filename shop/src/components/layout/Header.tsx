import { useState } from "react";
import { Link, NavLink } from "react-router";
import { useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import { useAccountSession } from "../../features/auth/useAccountSession";
import { SearchBar } from "../../features/catalog/SearchBar";
import logo from "../../assets/images/logo.png";
import userIcon from "../../assets/icons/user.svg";
import searchIcon from "../../assets/icons/search.svg";
import heartIcon from "../../assets/icons/heart.svg";
import cartIcon from "../../assets/icons/cart.svg";
import styles from "./Header.module.css";

const menu = [
  { label: "Inicio", to: "/" },
  { label: "Tienda", to: "/" },
  { label: "Sobre nosotros", to: "/about" },
  { label: "Contacto", to: "/contact" },
];

export function Header() {
  const cartCount = useAppSelector(selectCartCount);
  const { isSignedIn, user, signOut } = useAccountSession();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const accountLink = isSignedIn ? (
    <NavLink to="/my-orders" aria-label="Mis pedidos">
      <img src={userIcon} alt="" />
    </NavLink>
  ) : (
    <NavLink to="/login" aria-label="Entrar">
      <img src={userIcon} alt="" />
    </NavLink>
  );

  return (
    <>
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
          {accountLink}
          <button
            type="button"
            aria-label="Buscar"
            aria-expanded={isSearchOpen}
            className={isSearchOpen ? styles.searchActive : undefined}
            onClick={() => setIsSearchOpen(!isSearchOpen)}
          >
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
      {isSearchOpen && <SearchBar onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
