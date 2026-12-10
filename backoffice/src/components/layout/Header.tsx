import { NavLink, useNavigate } from "react-router";
import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useGetMeQuery, useLogoutMutation } from "../../features/auth/authApi";
import { loggedOut } from "../../features/auth/authSlice";

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isSignedIn = useAppSelector((state) => state.auth.isSignedIn);
  const { data: user } = useGetMeQuery();
  const [logout] = useLogoutMutation();

  function handleLogout() {
    dispatch(loggedOut());
    // When the API has closed the session, we forget the data of this user
    void logout().finally(() => dispatch(api.util.resetApiState()));
    navigate("/login");
  }

  return (
    <header className="header">
      <strong>Furniro Backoffice</strong>
      <nav>
        <NavLink to="/products">Productos</NavLink>
        <NavLink to="/orders">Pedidos</NavLink>
        <NavLink to="/customers">Clientes</NavLink>
        {isSignedIn ? (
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
