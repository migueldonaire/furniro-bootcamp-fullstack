import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
});
