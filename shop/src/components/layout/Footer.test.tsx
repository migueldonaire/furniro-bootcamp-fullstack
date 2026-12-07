import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Footer } from "./Footer";

// La API contesta su versión sin llamar a la red
vi.mock("../../app/api", async (original) => ({
  ...(await original<typeof import("../../app/api")>()),
  useGetHealthQuery: () => ({ data: { version: "1.2.0" }, isError: false }),
}));

describe("Footer", () => {
  it("shows the 4 columns, the copyright and the versions", () => {
    renderWithProviders(<Footer />);
    for (const name of ["Furniro.", "Enlaces", "Ayuda", "Newsletter"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getByText("© 2026 Furniro. Todos los derechos reservados.")).toBeInTheDocument();
    expect(screen.getByText(/API 1\.2\.0/)).toBeInTheDocument();
  });
});
