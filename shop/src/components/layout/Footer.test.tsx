import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { Footer } from "./Footer";

// The API answers its version without calling the network
vi.mock("../../app/api", async (original) => ({
  ...(await original<typeof import("../../app/api")>()),
  useGetHealthQuery: () => ({ data: { version: "1.2.0" }, isError: false }),
}));

describe("Footer", () => {
  it("Scenario: See the footer without the newsletter", () => {
    // Given a visitor on any page
    // When they look at the footer
    renderWithProviders(<Footer />);

    // Then they see the three columns, the copyright and the versions
    for (const name of ["Furniro.", "Enlaces", "Ayuda"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getByText("© 2026 Furniro. Todos los derechos reservados.")).toBeInTheDocument();
    expect(screen.getByText(/API 1\.2\.0/)).toBeInTheDocument();
    // And there is no «Newsletter» nor «Suscribirse»
    expect(screen.queryByRole("heading", { name: "Newsletter" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Suscribirse" })).not.toBeInTheDocument();
  });

  it("Scenario: The footer links go to their pages", () => {
    // Given a visitor looks at the footer
    renderWithProviders(<Footer />);

    // Then each link goes to its own page, not to the home page
    const links = {
      "Sobre nosotros": "/about",
      Contacto: "/contact",
      "Formas de pago": "/payment-methods",
      Devoluciones: "/returns",
      "Política de privacidad": "/privacy",
    };
    for (const [name, href] of Object.entries(links)) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });
});
