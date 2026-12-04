import { act, fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { itemAdded } from "../../features/cart/cartSlice";
import { loggedIn } from "../../features/auth/authSlice";
import { ProtectedRoute } from "../../features/auth/ProtectedRoute";
import { useGetMeQuery } from "../../features/auth/authApi";
import { Header } from "./Header";

vi.mock("../../features/auth/authApi", () => ({
  useGetMeQuery: vi.fn(),
}));

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: null,
  stock: 5,
  quantity: 2,
};

const ana = { id: "1", name: "Ana", lastName: "García", email: "ana@mail.com", role: "CUSTOMER" };

describe("Header", () => {
  beforeEach(() => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
  });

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

  it("uses the classes of index.css and marks the current page", () => {
    renderWithProviders(<Header />, "/cart");
    expect(screen.getByRole("banner")).toHaveClass("header");
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).not.toHaveClass("active");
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

  it("Escenario: Cerrar sesión en la tienda", () => {
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });
    expect(screen.getByText("Hola, Ana")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(screen.queryByText("Hola, Ana")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(store.getState().auth.token).toBeNull();
  });

  it("Escenario: Después de cerrar sesión no ve sus pedidos", () => {
    const { store } = renderWithProviders(
      <>
        <Header />
        <Routes>
          <Route path="/" element={<h1>Catálogo</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-orders" element={<h1>Mis pedidos</h1>} />
          </Route>
          <Route path="/login" element={<h1>Pantalla de inicio de sesión</h1>} />
        </Routes>
      </>,
    );
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    fireEvent.click(screen.getByRole("link", { name: "Mis pedidos" }));

    expect(screen.queryByRole("heading", { name: "Mis pedidos" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Pantalla de inicio de sesión" }),
    ).toBeInTheDocument();
  });
});
