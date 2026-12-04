import { act, fireEvent, screen } from "@testing-library/react";
<<<<<<< HEAD
=======
import { Route, Routes } from "react-router";
>>>>>>> origin
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Header } from "./Header";
import { itemAdded } from "../../features/cart/cartSlice";
import { loggedIn } from "../../features/auth/authSlice";
<<<<<<< HEAD
import { useGetMeQuery } from "../../features/auth/authApi";

vi.mock("../../features/auth/authApi", () => ({ useGetMeQuery: vi.fn() }));

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const ana = {
  id: "u1",
  name: "Ana",
  lastName: "López",
  email: "ana@mail.com",
  role: "CUSTOMER" as const,
};

describe("Header", () => {
  beforeEach(() => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
  });

  it("Escenario: Ver mi nombre en la cabecera", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });

    expect(screen.getByText("Hola, Ana")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Entrar" })).not.toBeInTheDocument();
  });

  it("Escenario: Recargar la página sin perder la sesión", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
    const { store } = renderWithProviders(<Header />, "/my-orders");
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });

    expect(useGetMeQuery).toHaveBeenLastCalledWith(undefined, { skip: false });
    expect(screen.getByText("Hola, Ana")).toBeInTheDocument();
  });

  it("does not ask the API for the user when nobody has logged in", () => {
    renderWithProviders(<Header />);
    expect(useGetMeQuery).toHaveBeenLastCalledWith(undefined, { skip: true });
  });

  it("«Salir» forgets the token and shows «Entrar» again", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });

    fireEvent.click(screen.getByRole("button", { name: "Salir" }));

    expect(store.getState().auth.token).toBeNull();
    expect(screen.getByRole("link", { name: "Entrar" })).toBeInTheDocument();
=======
import { ProtectedRoute } from "../../features/auth/ProtectedRoute";
import { useGetMeQuery } from "../../features/auth/authApi";

vi.mock("../../features/auth/authApi", () => ({
  useGetMeQuery: vi.fn(),
}));

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const ana = { id: "1", name: "Ana", lastName: "García", email: "ana@mail.com", role: "CUSTOMER" };

describe("Header", () => {
  beforeEach(() => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
>>>>>>> origin
  });

  it("shows the name of the app and the menu", () => {
    renderWithProviders(<Header />);
    expect(screen.getByText("Furniro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Catálogo" })).toBeInTheDocument();
  });

  it("uses the classes of index.css and marks the current page", () => {
    renderWithProviders(<Header />, "/cart");
    expect(screen.getByRole("banner")).toHaveClass("header");
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).not.toHaveClass("active");
  });

  it("shows the units of the cart next to the cart link", () => {
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(
        itemAdded({
          productId: "nora",
          productName: "Silla Nora",
          unitPrice: 100,
          taxRate: 21,
          imgURL: "/silla-nora.jpg",
          stock: 5,
          quantity: 2,
        }),
      );
    });
    expect(screen.getByRole("link", { name: "Carrito (2)" })).toBeInTheDocument();
  });

  it("Escenario: Cerrar sesión en la tienda", () => {
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(loggedIn("fake-token"));
    });
    expect(screen.getByText("Ana")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(screen.queryByText("Ana")).not.toBeInTheDocument();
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
