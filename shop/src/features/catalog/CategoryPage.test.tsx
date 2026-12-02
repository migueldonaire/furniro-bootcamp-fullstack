import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { useGetCategoriesQuery, useGetProductsQuery } from "./catalogApi";
import { CategoryPage } from "./CategoryPage";
import { type Product } from "./product";

vi.mock("./catalogApi", () => ({
  useGetProductsQuery: vi.fn(),
  useGetCategoriesQuery: vi.fn(),
}));

const chairsId = "c0000000-0000-4000-8000-000000000001";
const decorationId = "c0000000-0000-4000-8000-000000000006";

const categories = [
  { id: chairsId, name: "Sillas" },
  { id: decorationId, name: "Decoración" },
];

function mockProducts(products: Product[]) {
  vi.mocked(useGetProductsQuery).mockReturnValue({
    data: { products, total: products.length },
    isLoading: false,
    error: undefined,
  } as never);
}

function renderCategoryPage(categoryId: string) {
  renderWithProviders(
    <Routes>
      <Route path="/categories/:categoryId" element={<CategoryPage />} />
    </Routes>,
    `/categories/${categoryId}`,
  );
}

describe("Category page", () => {
  beforeEach(() => {
    vi.mocked(useGetProductsQuery).mockClear();
    vi.mocked(useGetCategoriesQuery).mockReturnValue({
      data: categories,
      isLoading: false,
      error: undefined,
    } as never);
  });

  it("Scenario: View a category", () => {
    // Dado
    mockProducts([
      {
        id: "chair-1",
        imgURL: null,
        title: "Silla Nora",
        description: "Silla de comedor",
        basePrice: 100,
        taxRate: 21,
      },
      {
        id: "chair-2",
        imgURL: null,
        title: "Taburete Bruma",
        description: "Taburete alto",
        basePrice: 59,
        taxRate: 21,
      },
    ]);

    // Cuando
    renderCategoryPage(chairsId);

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      sort: undefined,
      categoryId: chairsId,
    });
    const titles = screen.getAllByRole("heading", { level: 2 }).map((title) => title.textContent);
    expect(titles).toEqual(["Silla Nora", "Taburete Bruma"]);
    expect(screen.getByRole("link", { name: "Sillas" })).toHaveAttribute("aria-current", "page");
  });

  it("Scenario: Category without active products", () => {
    // Dado
    mockProducts([]);

    // Cuando
    renderCategoryPage(decorationId);

    // Entonces
    expect(screen.getByText("No hay productos en esta categoría")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("Scenario: Category that does not exist", () => {
    // Dado
    const unknownId = "c0000000-0000-4000-8000-000000000099";

    // Cuando
    renderCategoryPage(unknownId);

    // Entonces
    expect(screen.getByText("Categoría no encontrada")).toBeInTheDocument();
    expect(useGetProductsQuery).not.toHaveBeenCalled();
  });
});
