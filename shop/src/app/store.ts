import { configureStore } from "@reduxjs/toolkit";
import type { CartItem } from "../features/cart/cartSlice";
import { api } from "./api";
import { rootReducer } from "./rootReducer";

// In localStorage go only the token and the cart, never the user or other personal data.
// When the app starts, ProtectedRoute asks GET /auth/me who the user is.
const TOKEN_KEY = "shop-token";
const CART_KEY = "shop-cart";

function loadToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function isCartItem(item: CartItem): boolean {
  return typeof item?.productId === "string" && typeof item?.quantity === "number";
}

// Reads the cart saved in localStorage. If there is nothing or it is not a valid cart, it starts empty.
export function loadCart(): { items: CartItem[] } {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) ?? "");
    if (Array.isArray(cart?.items) && cart.items.every(isCartItem)) {
      return { items: cart.items };
    }
  } catch {
    // It was not valid JSON: the cart starts empty
  }
  return { items: [] };
}

export function makeStore(preloadedState?: Partial<ReturnType<typeof rootReducer>>) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
    preloadedState,
  });
}

// The session and the cart are kept when you reload the page or open another tab
export const store = makeStore({ auth: { token: loadToken() }, cart: loadCart() });

store.subscribe(() => {
  const { auth, cart } = store.getState();
  if (auth.token) localStorage.setItem(TOKEN_KEY, auth.token);
  else localStorage.removeItem(TOKEN_KEY);
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
