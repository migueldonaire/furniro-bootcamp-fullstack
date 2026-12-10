import { beforeEach, describe, expect, it } from "vitest";
import { cartCleared, itemAdded } from "../features/cart/cartSlice";
import { loadCart, makeStore, store } from "./store";

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: null,
  stock: 5,
  quantity: 2,
};

describe("Cart saved in localStorage", () => {
  beforeEach(() => {
    store.dispatch(cartCleared());
    localStorage.clear();
  });

  it("Scenario: The cart stays the same after reloading the page", () => {
    store.dispatch(itemAdded(nora));

    const cartAfterReload = loadCart();

    expect(cartAfterReload.items).toEqual([nora]);
  });

  it("Scenario: Another tab sees the same products", () => {
    localStorage.setItem("shop-cart", JSON.stringify({ items: [nora] }));

    const newTab = makeStore({ cart: loadCart() });

    expect(newTab.getState().cart.items).toEqual([nora]);
  });

  it("Scenario: After confirming the order the cart is still empty after reloading", () => {
    store.dispatch(itemAdded(nora));

    store.dispatch(cartCleared());

    expect(loadCart().items).toEqual([]);
  });

  it("Scenario: Something that is not a cart in localStorage starts an empty cart", () => {
    localStorage.setItem("shop-cart", "esto no es un carrito");
    expect(loadCart()).toEqual({ items: [] });

    localStorage.setItem("shop-cart", JSON.stringify({ items: "nada" }));
    expect(loadCart()).toEqual({ items: [] });
  });
});
