import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Pagination } from "@furniro/ui";

// Only checks that the backoffice can use our component library (packages/ui).
// The component itself is tested in packages/ui.
describe("@furniro/ui", () => {
  it("the backoffice can import and render a component of the library", () => {
    // Dado 3 páginas
    render(<Pagination currentPage={1} totalPages={3} onPageChange={() => {}} />);

    // Entonces se ve la paginación de la librería
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
  });
});
