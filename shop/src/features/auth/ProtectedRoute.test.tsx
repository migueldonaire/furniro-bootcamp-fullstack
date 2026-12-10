import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { ProtectedRoute } from "./ProtectedRoute";

function apiAnswers(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status }))),
  );
}

function renderPrivatePage() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>Página de login</p>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/private" element={<p>Privado</p>} />
      </Route>
    </Routes>,
    "/private",
  );
}

describe("ProtectedRoute", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends you to the login if there is no session", async () => {
    apiAnswers(401, { message: "No has iniciado sesión" });

    renderPrivatePage();

    expect(await screen.findByText("Página de login")).toBeInTheDocument();
  });

  it("shows the page if the session cookie is still valid", async () => {
    apiAnswers(200, { id: "1", name: "Ana", email: "ana@mail.com", role: "CUSTOMER" });

    const { store } = renderPrivatePage();

    expect(await screen.findByText("Privado")).toBeInTheDocument();
    expect(store.getState().auth.isSignedIn).toBe(true);
  });
});
