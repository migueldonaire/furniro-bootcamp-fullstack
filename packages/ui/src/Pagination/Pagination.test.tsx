import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getVisiblePages } from "./getVisiblePages";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("with few pages it shows all of them, without '…'", () => {
    expect(getVisiblePages(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("on the first page it shows 1 2 3 4 … 12 13", () => {
    expect(getVisiblePages(1, 13)).toEqual([1, 2, 3, 4, "…", 12, 13]);
  });

  it("in the middle it shows the current page with its neighbours", () => {
    expect(getVisiblePages(7, 13)).toEqual([1, 2, "…", 6, 7, 8, "…", 12, 13]);
  });

  it("on the last page it shows 1 2 … 10 11 12 13", () => {
    expect(getVisiblePages(13, 13)).toEqual([1, 2, "…", 10, 11, 12, 13]);
  });

  it("does not use '…' to hide a single page", () => {
    // Dado 7 páginas y estando en la 1, solo faltaría la 5
    // Entonces se muestra la 5 en vez de "…"
    expect(getVisiblePages(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("the '…' is not a button", () => {
    // Dado 13 páginas, estando en la 7
    render(<Pagination currentPage={7} totalPages={13} onPageChange={() => {}} />);

    // Entonces hay "…" en pantalla, pero los botones son solo las páginas, Anterior y Siguiente
    expect(screen.getAllByText("…")).toHaveLength(2);
    expect(screen.getAllByRole("button")).toHaveLength(9);
  });

  it("with only one page it shows nothing", () => {
    // Dado 1 sola página
    const { container } = render(
      <Pagination currentPage={1} totalPages={1} onPageChange={() => {}} />,
    );

    // Entonces no se pinta la paginación
    expect(container).toBeEmptyDOMElement();
  });

  it("clicking a page, « or » calls onPageChange with that page", async () => {
    // Dado 5 páginas, estando en la 3
    const onPageChange = vi.fn();
    render(<Pagination currentPage={3} totalPages={5} onPageChange={onPageChange} />);

    // Cuando se pulsa la página 5, « y »
    await userEvent.click(screen.getByRole("button", { name: "5" }));
    await userEvent.click(screen.getByRole("button", { name: "Página anterior" }));
    await userEvent.click(screen.getByRole("button", { name: "Página siguiente" }));

    // Entonces se pide la 5, la 2 y la 4
    expect(onPageChange.mock.calls).toEqual([[5], [2], [4]]);
  });

  it("marks the current page", () => {
    // Dado 5 páginas, estando en la 2
    render(<Pagination currentPage={2} totalPages={5} onPageChange={() => {}} />);

    // Entonces la 2 es la página actual
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
  });

  it("can show other texts in the buttons and add a class", () => {
    // Dado la paginación de la tienda, con "Anterior", "Siguiente" y su propia clase
    render(
      <Pagination
        currentPage={2}
        totalPages={3}
        onPageChange={() => {}}
        previousLabel="Anterior"
        nextLabel="Siguiente"
        className="shopPagination"
      />,
    );

    // Entonces se ven esos textos y la clase está en la paginación
    expect(screen.getByText("Anterior")).toBeInTheDocument();
    expect(screen.getByText("Siguiente")).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toHaveClass("shopPagination");
  });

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
    // ...y un solo «…», entre 6 y 13 (entre 2 y 4 solo falta el 3, así que se pinta el 3)
    expect(screen.getAllByText("…")).toHaveLength(1);
  });
});
