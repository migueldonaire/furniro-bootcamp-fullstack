import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { AboutPage } from "./AboutPage";

describe("AboutPage", () => {
  it("Ver la página «Sobre nosotros»", () => {
    // Dado un visitante
    // Cuando abre «Sobre nosotros»
    renderWithProviders(<AboutPage />);

    // Entonces ve el título y el texto del bootcamp, con los 13 alumnos
    expect(screen.getByRole("heading", { name: "Sobre nosotros" })).toBeInTheDocument();
    expect(screen.getByText(/proyecto final del bootcamp/)).toBeInTheDocument();
    expect(screen.getByText("13")).toBeInTheDocument();
    expect(screen.getByText("alumnos")).toBeInTheDocument();
    // Y el logo de The Bridge
    expect(screen.getByRole("img", { name: "The Bridge" })).toBeInTheDocument();
  });
});
