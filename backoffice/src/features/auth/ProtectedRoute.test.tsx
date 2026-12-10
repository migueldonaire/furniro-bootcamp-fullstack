import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { useGetMeQuery } from "./authApi";
import { ProtectedRoute } from "./ProtectedRoute";

// Fake authApi: we decide what GET /auth/me answers
vi.mock("./authApi", () => ({
  useGetMeQuery: vi.fn(),
}));

type GetMeResult = ReturnType<typeof useGetMeQuery>;

function protectedProducts() {
  return (
    <Routes>
      <Route path="/login" element={<p>Página de login</p>} />
      <Route element={<ProtectedRoute role="ADMIN" />}>
        <Route path="/products" element={<p>Listado de productos</p>} />
      </Route>
    </Routes>
  );
}

describe("Iniciar sesión en el backoffice", () => {
  beforeEach(() => {
    // By default /auth/me answers 401: there is no session cookie
    vi.mocked(useGetMeQuery).mockReturnValue({
      isError: true,
      error: { status: 401 },
    } as unknown as GetMeResult);
  });

  it("Scenario: Without session", () => {
    renderWithProviders(protectedProducts(), "/products");
    expect(screen.getByText("Página de login")).toBeInTheDocument();
    expect(screen.queryByText("Listado de productos")).not.toBeInTheDocument();
  });

  it("sends you to the login when the session has expired", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({} as unknown as GetMeResult);

    renderWithProviders(protectedProducts(), "/products", {
      auth: { isSignedIn: false, sessionExpired: true },
    });

    expect(screen.getByText("Página de login")).toBeInTheDocument();
  });

  it("shows the page to an admin whose session cookie is still valid", () => {
    vi.mocked(useGetMeQuery).mockReturnValue({
      data: { id: "a1", name: "Luis", role: "ADMIN" },
    } as unknown as GetMeResult);

    renderWithProviders(protectedProducts(), "/products");

    expect(screen.getByText("Listado de productos")).toBeInTheDocument();
  });
});
