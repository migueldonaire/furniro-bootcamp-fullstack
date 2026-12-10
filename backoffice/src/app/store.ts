import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api";
import { rootReducer } from "./rootReducer";

// FUR-179: nothing goes to localStorage. The session lives in HttpOnly cookies
// and ProtectedRoute asks GET /auth/me who the user is.
const OLD_TOKEN_KEY = "backoffice-token"; // where the token was before FUR-179

export function makeStore(preloadedState?: Partial<ReturnType<typeof rootReducer>>) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
    preloadedState,
  });
}

export const store = makeStore();

// Deletes the token that older versions saved in localStorage
localStorage.removeItem(OLD_TOKEN_KEY);

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
