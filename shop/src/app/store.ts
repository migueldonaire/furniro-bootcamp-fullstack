import { configureStore } from "@reduxjs/toolkit";
import type { CartItem } from "../features/cart/cartSlice";
import { api } from "./api";
import { rootReducer } from "./rootReducer";

// In localStorage goes only the cart, never the token, the user or other personal data.
// FUR-179: the session lives in HttpOnly cookies; GET /auth/me says who the user is.
const CART_KEY = "shop-cart";
const OLD_TOKEN_KEY = "shop-token"; // where the token was before FUR-179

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

// The cart is kept when you reload the page or open another tab
export const store = makeStore({ cart: loadCart() });

// Deletes the token that older versions saved in localStorage
localStorage.removeItem(OLD_TOKEN_KEY);

store.subscribe(() => {
  localStorage.setItem(CART_KEY, JSON.stringify(store.getState().cart));
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
