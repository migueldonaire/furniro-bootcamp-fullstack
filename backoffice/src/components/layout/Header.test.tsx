import { fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Header } from "./Header";
import { useGetMeQuery } from "../../features/auth/authApi";

vi.mock("../../features/auth/authApi", () => ({
  useGetMeQuery: vi.fn(),
  useLogoutMutation: () => [mockLogout],
}));

const mockLogout = vi.hoisted(() => vi.fn());

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const luis = { id: "2", name: "Luis", lastName: "Pérez", email: "luis@furniro.com", role: "ADMIN" };
const signedIn = { auth: { isSignedIn: true, sessionExpired: false } };

describe("Header", () => {
  beforeEach(() => {
    vi.mocked(useGetMeQuery).mockReturnValue({ data: luis } as unknown as GetMeResult);
    mockLogout.mockReset();
    mockLogout.mockResolvedValue({});
  });

  it("Scenario: See the header as an administrator", () => {
    renderWithProviders(<Header />, "/products", signedIn);

    expect(screen.getByRole("link", { name: "Furniro Backoffice" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(screen.getByRole("link", { name: "Productos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pedidos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clientes" })).toBeInTheDocument();
    expect(screen.getByText("Luis Pérez")).toBeInTheDocument();
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
  });

  it("Scenario: The current page is marked in the menu", () => {
    renderWithProviders(<Header />, "/orders", signedIn);

    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Productos" })).not.toHaveAttribute("aria-current");
  });

  it("Scenario: Log out at the backoffice", () => {
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/products" element={<Header />} />
        <Route path="/login" element={<h1>Pantalla de inicio de sesión</h1>} />
      </Routes>,
      "/products",
      signedIn,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(
      screen.getByRole("heading", { name: "Pantalla de inicio de sesión" }),
    ).toBeInTheDocument();
    expect(store.getState().auth.isSignedIn).toBe(false);
    expect(mockLogout).toHaveBeenCalled(); // POST /auth/logout revokes the refresh token
  });

  it("Scenario: Without a session the header only shows the brand", () => {
    renderWithProviders(<Header />, "/login");

    expect(screen.getByRole("link", { name: "Furniro Backoffice" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByText("Luis Pérez")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });
});
