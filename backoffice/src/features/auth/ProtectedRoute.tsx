import { Navigate, Outlet, useLocation } from "react-router";
import { useAppSelector } from "../../app/hooks";
import { useGetMeQuery } from "./authApi";

type ProtectedRouteProps = {
  role?: "ADMIN"; // optional: if it is set, the user needs that role
};

// Hiding pages is NOT security: the API must check the token and the role too
export function ProtectedRoute({ role }: Readonly<ProtectedRouteProps>) {
  const isSignedIn = useAppSelector((state) => state.auth.isSignedIn);
  const sessionExpired = useAppSelector((state) => state.auth.sessionExpired);
  const location = useLocation();
  // FUR-179: we cannot read the cookie, so we always ask the API who we are
  const { data: user, isError } = useGetMeQuery();

  if (!isSignedIn && (sessionExpired || isError)) {
    // No session, or it has expired: to the login, and then back here
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (!user) {
    return <p>Cargando...</p>;
  }
  if (role && user.role !== role) {
    return <p className="error">No tienes permiso para ver esta página.</p>;
  }
  return <Outlet />;
}
