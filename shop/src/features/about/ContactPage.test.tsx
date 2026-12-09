import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { ContactPage } from "./ContactPage";

describe("ContactPage", () => {
  it("Ver la página «Contacto»", () => {
    // Dado un visitante
    // Cuando abre «Contacto»
    renderWithProviders(<ContactPage />);

    // Entonces ve la dirección de ADEIT y el mapa
    expect(screen.getByRole("heading", { name: "Contacto" })).toBeInTheDocument();
    expect(screen.getByText("Plaza Virgen de la Paz, 3")).toBeInTheDocument();
    expect(screen.getByText("46001 València")).toBeInTheDocument();
    expect(screen.getByTitle("Mapa de ADEIT en València")).toBeInTheDocument();
  });
});
