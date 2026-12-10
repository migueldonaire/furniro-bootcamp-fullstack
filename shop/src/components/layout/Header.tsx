import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router";
import { useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import { useAccountSession } from "../../features/auth/useAccountSession";
import { SearchBar } from "../../features/catalog/SearchBar";
import logo from "../../assets/images/logo.png";
import userIcon from "../../assets/icons/user.svg";
import userSignedInIcon from "../../assets/icons/user-signed-in.svg";
import boxIcon from "../../assets/icons/box.svg";
import logOutIcon from "../../assets/icons/log-out.svg";
import searchIcon from "../../assets/icons/search.svg";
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
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  // A click outside the account box closes the dropdown
  useEffect(() => {
    if (!isAccountOpen) return;
    function closeIfOutside(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setIsAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", closeIfOutside);
    return () => document.removeEventListener("mousedown", closeIfOutside);
  }, [isAccountOpen]);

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
        </nav>

        <div className={styles.icons}>
          {isSignedIn ? (
            <div className={styles.account} ref={accountRef}>
              <button
                type="button"
                className={styles.accountButton}
                aria-label="Mi cuenta"
                aria-expanded={isAccountOpen}
                onClick={() => setIsAccountOpen(!isAccountOpen)}
              >
                <img src={userSignedInIcon} alt="" />
                {user && <span className={styles.accountName}>{user.name}</span>}
              </button>
              {isAccountOpen && (
                <div className={styles.dropdown}>
                  {user && (
                    <div className={styles.identity}>
                      <strong>Hola, {user.name}</strong>
                      <span>{user.email}</span>
                    </div>
                  )}
                  <Link
                    to="/my-orders"
                    className={styles.item}
                    onClick={() => setIsAccountOpen(false)}
                  >
                    <img src={boxIcon} alt="" /> Mis pedidos
                  </Link>
                  <button
                    type="button"
                    className={styles.item}
                    onClick={() => {
                      setIsAccountOpen(false);
                      signOut();
                    }}
                  >
                    <img src={logOutIcon} alt="" /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <NavLink to="/login" aria-label="Iniciar sesión">
              <img src={userIcon} alt="" />
            </NavLink>
          )}
          <button
            type="button"
            aria-label="Buscar"
            aria-expanded={isSearchOpen}
            className={isSearchOpen ? styles.searchActive : undefined}
            onClick={() => setIsSearchOpen(!isSearchOpen)}
          >
            <img src={searchIcon} alt="" />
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
