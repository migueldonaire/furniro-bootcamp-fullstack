import { act, fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Header } from "./Header";
import { loggedIn } from "../../features/auth/authSlice";
import { useGetMeQuery } from "../../features/auth/authApi";

vi.mock("../../features/auth/authApi", () => ({
  useGetMeQuery: vi.fn(),
  useLogoutMutation: () => [mockLogout],
}));

const mockLogout = vi.hoisted(() => vi.fn());

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const luis = { id: "2", name: "Luis", lastName: "Pérez", email: "luis@furniro.com", role: "ADMIN" };

describe("Header", () => {
  beforeEach(() => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: luis } as unknown as GetMeResult);
    mockLogout.mockReset();
    mockLogout.mockResolvedValue({});
  });

  it("shows the name of the app and the menu", () => {
    renderWithProviders(<Header />);
    expect(screen.getByText("Furniro Backoffice")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Productos" })).toBeInTheDocument();
  });

  it("uses the classes of index.css and marks the current page", () => {
    renderWithProviders(<Header />, "/orders");
    expect(screen.getByRole("banner")).toHaveClass("header");
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).not.toHaveClass("active");
  });

  it("Escenario: Cerrar sesión en el backoffice", () => {
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/products" element={<Header />} />
        <Route path="/login" element={<h1>Pantalla de inicio de sesión</h1>} />
      </Routes>,
      "/products",
    );
    act(() => {
      store.dispatch(loggedIn());
    });
    expect(screen.getByText("Luis")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(
      screen.getByRole("heading", { name: "Pantalla de inicio de sesión" }),
    ).toBeInTheDocument();
    expect(store.getState().auth.isSignedIn).toBe(false);
    expect(mockLogout).toHaveBeenCalled(); // POST /auth/logout revokes the refresh token
  });
});
