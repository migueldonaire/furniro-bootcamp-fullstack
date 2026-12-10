import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Footer } from "./Footer";

vi.mock("../../app/api", async (original) => ({
  ...(await original<typeof import("../../app/api")>()),
  useGetHealthQuery: () => ({ data: { version: "1.8.0" }, isError: false }),
}));

describe("Footer", () => {
  it("Scenario: The footer shows the project and the versions", () => {
    // Dado cualquier página del backoffice
    // Cuando el administrador mira el pie
    renderWithProviders(<Footer />);

    // Entonces ve el texto del proyecto educativo
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Furniro Backoffice · Proyecto educativo de los alumnos de The Bridge",
    );
    // Y las versiones de la web y de la API
    expect(screen.getByText(/^Web .+ · API 1\.8\.0$/)).toBeInTheDocument();
  });
});
