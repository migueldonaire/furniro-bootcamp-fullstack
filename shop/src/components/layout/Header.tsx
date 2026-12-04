import { NavLink } from "react-router";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { selectCartCount } from "../../features/cart/cartSlice";
import { useGetMeQuery } from "../../features/auth/authApi";
import { loggedOut } from "../../features/auth/authSlice";

export function Header() {
  const dispatch = useAppDispatch();
  const cartCount = useAppSelector(selectCartCount);
  const token = useAppSelector((state) => state.auth.token);
  const { data: user } = useGetMeQuery(undefined, { skip: !token });

  function handleLogout() {
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
  }

  return (
    <header className="header">
      <strong>Furniro</strong>
      <nav>
        <NavLink to="/" end>
          Catálogo
        </NavLink>
        <NavLink to="/cart">Carrito{cartCount > 0 ? ` (${cartCount})` : ""}</NavLink>
        <NavLink to="/my-orders">Mis pedidos</NavLink>
        {token ? (
          <>
            {user && <span>Hola, {user.name}</span>}
            <button type="button" onClick={handleLogout}>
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
