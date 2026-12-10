import { createSlice } from "@reduxjs/toolkit";

// FUR-179: the token is NOT in the store anymore. It lives in an HttpOnly cookie
// that JavaScript cannot read. The store only knows if there is a session.
// The user (name, email, role...) comes from GET /auth/me (authApi.ts).
type AuthState = {
  isSignedIn: boolean; // true after the login or when GET /auth/me answers OK
  sessionExpired: boolean; // true when the session ended by itself: LoginPage shows a notice
};

const initialState: AuthState = { isSignedIn: false, sessionExpired: false };

// Reducers never change the state: they return a NEW object
// with the old values (...state) and the ones that change.
export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loggedIn: (state) => ({ ...state, isSignedIn: true, sessionExpired: false }),
    // dispatch(loggedOut()) and then dispatch(api.util.resetApiState())
    // so that the data of the previous user (GET /auth/me...) is forgotten
    loggedOut: (state) => ({ ...state, isSignedIn: false, sessionExpired: false }),
    // app/api.ts dispatches it when POST /auth/refresh fails
    sessionExpired: (state) => ({ ...state, isSignedIn: false, sessionExpired: true }),
  },
});

export const { loggedIn, loggedOut, sessionExpired } = authSlice.actions;
export default authSlice.reducer;
