import { NavLink } from "react-router";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import { useAccountSession } from "../../features/auth/useAccountSession";

export function Header() {
  const cartCount = useAppSelector(selectCartCount);
  const { isSignedIn, user, signOut } = useAccountSession();

  return (
    <header className="header">
      <strong>Furniro</strong>
      <nav>
        <NavLink to="/" end>
          Catálogo
        </NavLink>
        <NavLink to="/cart">Carrito{cartCount > 0 ? ` (${cartCount})` : ""}</NavLink>
        <NavLink to="/my-orders">Mis pedidos</NavLink>
        {isSignedIn ? (
          <>
            <span>{user?.name}</span>
            <button type="button" onClick={signOut}>
              Cerrar sesión
            </button>
          </>
        ) : (
          <NavLink to="/login">Iniciar sesión</NavLink>
        )}
      </nav>
    </header>
  );
}
