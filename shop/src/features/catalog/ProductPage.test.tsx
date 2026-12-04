import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { useGetProductQuery } from "./catalogApi";
import { type ProductDetail } from "./product";
import { ProductPage } from "./ProductPage";

vi.mock("./catalogApi", () => ({
  useGetProductQuery: vi.fn(),
}));

const chairNora: ProductDetail = {
  id: "d0000000-0000-4000-8000-000000000001",
  title: "Silla Nora",
  description: "Silla de diseño con asiento envolvente blanco y patas de madera.",
  sku: "FUR-SIL-001",
  categoryName: "Sillas",
  basePrice: 100,
  taxRate: 21,
  stock: 5,
  images: ["/silla-nora-1.jpg", "/silla-nora-2.jpg"],
};

function mockProduct(result: object) {
  vi.mocked(useGetProductQuery).mockReturnValue(result as never);
}

function renderProductPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/products/:productId" element={<ProductPage />} />
    </Routes>,
    `/products/${chairNora.id}`,
  );
}

describe("Product page", () => {
  it("Scenario: View the product page", () => {
    // Dado
    mockProduct({ data: chairNora, isLoading: false, error: undefined });

    // Cuando
    renderProductPage();

    // Entonces
    expect(screen.getByRole("heading", { level: 1, name: "Silla Nora" })).toBeInTheDocument();
    expect(screen.getByText(chairNora.description)).toBeInTheDocument();
    expect(screen.getByText("Sillas")).toBeInTheDocument();
    expect(screen.getByText("FUR-SIL-001")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Silla Nora" })).toHaveAttribute(
      "src",
      "/silla-nora-1.jpg",
    );
    expect(screen.getAllByRole("button", { name: /Ver foto/ })).toHaveLength(2);
    expect(screen.getByText(/121,00/)).toBeInTheDocument();
    expect(screen.getByText("5 unidades disponibles")).toBeInTheDocument();
  });

  it("Scenario: Product without images", () => {
    // Dado
    mockProduct({
      data: { ...chairNora, title: "Mesa Asgaard", images: [] },
      isLoading: false,
      error: undefined,
    });

    // Cuando
    renderProductPage();

    // Entonces
    expect(screen.getByText("No existe imagen")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Mesa Asgaard" })).not.toBeInTheDocument();
  });

  it("Scenario: Out-of-stock product", async () => {
    // Dado
    mockProduct({
      data: { ...chairNora, title: "Taburete Lolito", stock: 0 },
      isLoading: false,
      error: undefined,
    });

    // Cuando
    const { store } = renderProductPage();
    await userEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));

    // Entonces
    expect(screen.getByText("Agotado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Añadir al carrito" })).toBeDisabled();
    expect(store.getState().cart.items).toHaveLength(0);
  });

  it("Scenario: Inactive or missing product", () => {
    // Dado
    mockProduct({ data: undefined, isLoading: false, error: { status: 404 } });

    // Cuando
    renderProductPage();

    // Entonces
    expect(screen.getByText("Producto no encontrado")).toBeInTheDocument();
  });

  it("Scenario: Share the product", () => {
    // Dado
    mockProduct({ data: chairNora, isLoading: false, error: undefined });

    // Cuando
    renderProductPage();

    // Entonces
    const pageUrl = encodeURIComponent(window.location.href);
    const shareLinks = [
      ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`],
      ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`],
      ["X", `https://x.com/intent/post?url=${pageUrl}`],
    ];
    for (const [network, href] of shareLinks) {
      const link = screen.getByRole("link", { name: `Compartir en ${network}` });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
    }
  });
});
