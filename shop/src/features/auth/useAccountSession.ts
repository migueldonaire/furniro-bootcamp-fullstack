import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { cartCleared } from "../cart/cartSlice";
import { useGetMeQuery, useLogoutMutation } from "./authApi";
import { loggedOut } from "./authSlice";

export function useAccountSession() {
  const dispatch = useAppDispatch();
  const isSignedIn = useAppSelector((state) => state.auth.isSignedIn);
  // Without skip: only the API knows if the cookie is still valid
  const { currentData, data } = useGetMeQuery();
  const [logout] = useLogoutMutation();

  function signOut() {
    dispatch(loggedOut());
    dispatch(cartCleared());
    // When the API has closed the session, we forget the data of this user
    void logout().finally(() => dispatch(api.util.resetApiState()));
  }

  return { isSignedIn, user: isSignedIn ? (currentData ?? data) : undefined, signOut };
}
