import { api } from "../../app/api";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useGetMeQuery } from "./authApi";
import { loggedOut } from "./authSlice";

export function useAccountSession() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const { currentData, data } = useGetMeQuery(undefined, { skip: !token });

  function signOut() {
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
  }

  return { isSignedIn: Boolean(token), user: token ? (currentData ?? data) : undefined, signOut };
}
