import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { itemAdded } from "../../features/cart/cartSlice";
import { Header } from "./Header";

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: null,
  stock: 5,
  quantity: 2,
};

describe("Header", () => {
  it("shows the logo, the menu and the icons", () => {
    renderWithProviders(<Header />);
    // El logo lleva al inicio
    expect(screen.getByRole("link", { name: "Furniro" })).toHaveAttribute("href", "/");
    for (const name of ["Inicio", "Tienda", "Sobre nosotros", "Contacto"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    // Sin sesión, la cuenta lleva a «Entrar»
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Buscar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Favoritos" })).toBeInTheDocument();
  });

  it("shows the number of products and goes to the cart", () => {
    // Dado: 2 productos en el carrito
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Entonces: ve el 2 y el icono lleva a /cart
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveAttribute("href", "/cart");
  });
});
