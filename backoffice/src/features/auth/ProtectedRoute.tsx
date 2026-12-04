import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useGetMeQuery } from "./authApi";
import { loggedOut } from "./authSlice";

type ProtectedRouteProps = {
  role?: "ADMIN"; // optional: if it is set, the user needs that role
};

// Hiding pages is NOT security: the API must check the token and the role too
export function ProtectedRoute({ role }: Readonly<ProtectedRouteProps>) {
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();
  const location = useLocation();
  // Without a token there is nobody to ask for: skip the request
  const { data: user, isLoading, isError, error } = useGetMeQuery(undefined, { skip: !token });
  // 401 = the API says the token is not valid (expired...)
  const tokenExpired = error !== undefined && "status" in error && error.status === 401;

  useEffect(() => {
    // Forget the token that does not work (it is also removed from localStorage)
    if (tokenExpired) dispatch(loggedOut());
  }, [tokenExpired, dispatch]);

  if (!token || isError) {
    // No token, or the API says it is not valid (expired...): to the login
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (isLoading || !user) {
    return <p>Cargando...</p>;
  }
  if (role && user.role !== role) {
    return <p className="error">No tienes permiso para ver esta página.</p>;
  }
  return <Outlet />;
}
