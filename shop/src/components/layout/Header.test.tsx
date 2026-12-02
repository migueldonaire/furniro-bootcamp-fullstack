import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Header } from "./Header";
import { itemAdded } from "../../features/cart/cartSlice";
import { loggedIn } from "../../features/auth/authSlice";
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
    expect(screen.getByRole("link", { name: "Entrar" })).not.toHaveClass("active");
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
});
