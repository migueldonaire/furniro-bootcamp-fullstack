import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { AddToCartButton } from "./AddToCartButton";
import { itemAdded } from "./cartSlice";

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: "/silla-nora.jpg",
  stock: 5,
};

describe("AddToCartButton", () => {
  it("adds the chosen units to the cart", async () => {
    const { store } = renderWithProviders(<AddToCartButton product={nora} />);
    const input = screen.getByLabelText("Cantidad");
    await userEvent.clear(input);
    await userEvent.type(input, "2");
    await userEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(store.getState().cart.items[0].quantity).toBe(2);
  });

  it("shows a message when there is not enough stock", async () => {
    const { store } = renderWithProviders(<AddToCartButton product={nora} />);
    const input = screen.getByLabelText("Cantidad");
    await userEvent.clear(input);
    await userEvent.type(input, "6");
    await userEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Solo quedan 5 unidades");
    expect(store.getState().cart.items).toHaveLength(0);
  });

  it("counts the units already in the cart", async () => {
    const { store } = renderWithProviders(<AddToCartButton product={nora} />);
    act(() => {
      store.dispatch(itemAdded({ ...nora, quantity: 4 }));
    });
    const input = screen.getByLabelText("Cantidad");
    await userEvent.clear(input);
    await userEvent.type(input, "2");
    await userEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Solo quedan 5 unidades");
    expect(store.getState().cart.items[0].quantity).toBe(4);
  });

  it("shows a message when the quantity is 0", async () => {
    const { store } = renderWithProviders(<AddToCartButton product={nora} />);
    const input = screen.getByLabelText("Cantidad");
    await userEvent.clear(input);
    await userEvent.type(input, "0");
    await userEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(screen.getByRole("alert")).toHaveTextContent("La cantidad mínima es 1");
    expect(store.getState().cart.items).toHaveLength(0);
  });

  it("changes the quantity with the minus and plus buttons", async () => {
    renderWithProviders(<AddToCartButton product={nora} />);
    const input = screen.getByLabelText("Cantidad");
    const plus = screen.getByRole("button", { name: "Sumar una unidad" });
    const minus = screen.getByRole("button", { name: "Restar una unidad" });

    await userEvent.click(plus);
    await userEvent.click(plus);
    expect(input).toHaveValue(3);

    await userEvent.click(minus);
    expect(input).toHaveValue(2);
  });

  it("keeps the quantity between 1 and the stock", async () => {
    renderWithProviders(<AddToCartButton product={nora} />);
    const input = screen.getByLabelText("Cantidad");

    await userEvent.click(screen.getByRole("button", { name: "Restar una unidad" }));
    expect(input).toHaveValue(1);

    for (let i = 0; i < 6; i++) {
      await userEvent.click(screen.getByRole("button", { name: "Sumar una unidad" }));
    }
    expect(input).toHaveValue(5);
  });
});
