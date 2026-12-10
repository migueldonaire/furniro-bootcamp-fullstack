import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { InfoPage } from "./InfoPage";

describe("InfoPage", () => {
  it("Scenario: See a help page from the footer", () => {
    // Given a visitor
    // When they open «Formas de pago»
    renderWithProviders(<InfoPage title="Formas de pago" />);

    // Then they see that title and the notice that it is an educational project
    expect(screen.getByRole("heading", { name: "Formas de pago" })).toBeInTheDocument();
    expect(screen.getByText(/proyecto educativo/)).toBeInTheDocument();
    expect(screen.getByText(/The Bridge en València/)).toBeInTheDocument();
  });
});
