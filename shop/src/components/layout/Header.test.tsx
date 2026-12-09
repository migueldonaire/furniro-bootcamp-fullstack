import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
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
  it("shows the logo, the menu and the icons", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    renderWithProviders(<Header />);
    // The logo goes to the home page
    expect(screen.getByRole("link", { name: "Furniro" })).toHaveAttribute("href", "/");
    for (const name of ["Inicio", "Tienda", "Sobre nosotros", "Contacto"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    // Not signed in, the account link goes to "Iniciar sesión"
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Mis pedidos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buscar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Favoritos" })).toBeInTheDocument();
    // Account icon without session goes to /login
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
  });

  it("Scenario: Account icon goes to My orders when signed in", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
    renderWithProviders(<Header />);
    const accountLinks = screen.getAllByRole("link", { name: "Mis pedidos" });
    expect(accountLinks.some((link) => link.getAttribute("href") === "/my-orders")).toBe(true);
  });

  it("shows the number of products and goes to the cart", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    // Given: 2 products in the cart
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Then: sees the 2 and the icon goes to /cart
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveAttribute("href", "/cart");
  });

  it("Scenario: Sign out in the shop", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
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

  it("Scenario: After signing out they don't see their orders", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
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
  it("Scenario: Signing out empties the cart", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(loggedIn("fake-token"));
      store.dispatch(itemAdded(nora));
    });
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(store.getState().cart.items).toEqual([]);
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });
});

describe("Header search", () => {
  it("Scenario: The magnifier opens and closes the search bar", async () => {
    // Dado
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    const user = userEvent.setup();
    renderWithProviders(<Header />);
    const magnifier = screen.getByRole("button", { name: "Buscar" });

    // Cuando
    await user.click(magnifier);

    // Entonces
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(magnifier).toHaveAttribute("aria-expanded", "true");
    await user.click(magnifier);
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    expect(magnifier).toHaveAttribute("aria-expanded", "false");
  });

  it("Scenario: Searching closes the bar", async () => {
    // Dado
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    const user = userEvent.setup();
    renderWithProviders(<Header />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    // Cuando
    await user.type(screen.getByLabelText("Buscar productos"), "nora{Enter}");

    // Entonces
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });
});
