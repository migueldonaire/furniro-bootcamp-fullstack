import { screen, waitFor } from "@testing-library/react";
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
    // By default /auth/me has not answered anything (without a token it is skipped)
    vi.mocked(useGetMeQuery).mockReturnValue({
      isLoading: false,
      isError: false,
    } as unknown as GetMeResult);
  });

  it("Scenario: Without session", () => {
    renderWithProviders(protectedProducts(), "/products");
    expect(screen.getByText("Página de login")).toBeInTheDocument();
    expect(screen.queryByText("Listado de productos")).not.toBeInTheDocument();
  });

  it("Scenario: Expired token is removed", async () => {
    // Given: Luis has a token saved, but it has expired (the API answers 401)
    vi.mocked(useGetMeQuery).mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 401, data: { message: "Token no válido" } },
    } as unknown as GetMeResult);

    // When: he opens a page of the backoffice
    const { store } = renderWithProviders(protectedProducts(), "/products", {
      auth: { token: "expired-token" },
    });

    // Then: he sees the login and the token is forgotten
    expect(screen.getByText("Página de login")).toBeInTheDocument();
    await waitFor(() => expect(store.getState().auth.token).toBeNull());
  });
});
