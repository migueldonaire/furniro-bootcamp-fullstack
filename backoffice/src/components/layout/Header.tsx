import { NavLink, useNavigate } from "react-router";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useGetMeQuery } from "../../features/auth/authApi";
import { loggedOut } from "../../features/auth/authSlice";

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
    <header className="header">
      <strong>Furniro Backoffice</strong>
      <nav>
        <NavLink to="/products">Productos</NavLink>
        <NavLink to="/orders">Pedidos</NavLink>
        <NavLink to="/customers">Clientes</NavLink>
        {token ? (
          <>
            <span>{user?.name}</span>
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
