import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("en la página 5 de 14 se ven 1, 4, 5, 6 y 14, y no se ve el 10", () => {
    // Dado: estamos en la página 5 de un listado de 14 páginas
    render(<Pagination currentPage={5} totalPages={14} onPageChange={vi.fn()} />);

    // Cuando: se pinta la paginación (no hace falta hacer clic en nada)

    // Entonces: se ven la primera, la última y la actual con sus vecinas
    for (const page of ["1", "4", "5", "6", "14"]) {
      expect(screen.getByRole("button", { name: page })).toBeInTheDocument();
    }
    // ...no se pinta una página del medio como la 10
    expect(screen.queryByRole("button", { name: "10" })).not.toBeInTheDocument();
    // ...y hay dos «…»: entre 1 y 4, y entre 6 y 14
    expect(screen.getAllByText("…")).toHaveLength(2);
  });
});
