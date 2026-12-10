import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { CatalogPage } from "./CatalogPage";
import { useGetCategoriesQuery, useGetProductsQuery } from "./catalogApi";
import { type Product, type ProductsQuery } from "./product";

vi.mock("./catalogApi", () => ({
  useGetProductsQuery: vi.fn(),
  useGetCategoriesQuery: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(useGetCategoriesQuery).mockReturnValue({ data: undefined } as never);
});

// Fake API: gets ALL the products and does what the real API does:
// sorts by price if asked and returns only the 16 of the requested page + the total
function mockProducts(allProducts: Product[]) {
  vi.mocked(useGetProductsQuery).mockImplementation(((query: ProductsQuery) => {
    const sorted = [...allProducts]; // a copy, so the original list keeps its order
    if (query.sort === "price_asc") sorted.sort((a, b) => a.basePrice - b.basePrice);
    if (query.sort === "price_desc") sorted.sort((a, b) => b.basePrice - a.basePrice);
    const products = sorted.slice((query.page - 1) * 16, query.page * 16);
    return { data: { products, total: allProducts.length }, isLoading: false, error: undefined };
  }) as never);
}

// Creates N test products ("Producto 1", "Producto 2"...), all at 100 € without VAT
function createProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-${i + 1}`,
    imgURL: `https://example.com/producto-${i + 1}.jpg`,
    title: `Producto ${i + 1}`,
    description: "Descripción de prueba",
    basePrice: 100,
    taxRate: 21,
    stock: 10,
  }));
}

// Same, but each one with a different price, in no order (10, 80, 150, 220...)
function createProductsWithPrices(count: number): Product[] {
  return createProducts(count).map((product, i) => ({
    ...product,
    basePrice: ((i * 7) % count) * 10 + 10,
  }));
}

// The price (without VAT) of a product, found by its title
function priceOf(products: Product[], title: string | null) {
  return products.find((product) => product.title === title)?.basePrice ?? 0;
}

// The product titles, in the order they appear on screen
function titlesOnScreen() {
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
}

describe("Catálogo", () => {
  it("Escenario: Ver productos sin iniciar sesión", () => {
    // Dado: hay 29 productos activos; con la paginación se ven los 16 de la página 1
    mockProducts(createProducts(29));

    // Cuando: un visitante (sin iniciar sesión) abre la tienda
    renderWithProviders(<CatalogPage />);

    // Entonces: ve los 16 productos de la página, cada uno con su foto, su nombre y su precio
    expect(screen.getAllByRole("img")).toHaveLength(16);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(16);
    expect(screen.getAllByText("121,00 €")).toHaveLength(16);

    // Y un producto concreto enseña bien su foto principal y su nombre
    const photo = screen.getByRole("img", { name: "Producto 7" }); // el alt es el título
    expect(photo).toHaveAttribute("src", "https://example.com/producto-7.jpg");
    expect(screen.getByRole("heading", { name: "Producto 7" })).toBeInTheDocument();
  });

  it("Escenario: Precio con IVA", () => {
    // Dado: la Silla Nora cuesta 100 € sin IVA, con IVA 21 % (así la manda la API)
    mockProducts([
      {
        id: "silla-nora",
        imgURL: "https://example.com/silla-nora.jpg",
        title: "Silla Nora",
        description: "Silla de diseño",
        basePrice: 100, // sin IVA
        taxRate: 21,
        stock: 10,
      },
    ]);

    // Cuando: un visitante abre la tienda
    renderWithProviders(<CatalogPage />);

    // Entonces: ve la Silla Nora a 121,00 € (la web calcula el IVA)
    expect(screen.getByRole("heading", { name: "Silla Nora" })).toBeInTheDocument();
    expect(screen.getByText("121,00 €")).toBeInTheDocument();
  });

  it("Escenario: Precio con céntimos", () => {
    // Dado: un producto cuesta 19,99 € sin IVA, con IVA 21 %
    mockProducts([
      {
        id: "producto-centimos",
        imgURL: "https://example.com/cojin-coral.jpg",
        title: "Cojín Coral",
        description: "Cojín de prueba",
        basePrice: 19.99, // 19,99 × 1,21 = 24,1879 (más de 2 decimales)
        taxRate: 21,
        stock: 10,
      },
    ]);

    // Cuando: un visitante abre la tienda
    renderWithProviders(<CatalogPage />);

    // Entonces: lo ve a 24,19 € (redondeado a céntimos)
    expect(screen.getByText("24,19 €")).toBeInTheDocument();
  });

  it("Escenario: Producto sin foto", () => {
    // Dado: un producto sin imágenes (la API manda imgURL: null)
    mockProducts([
      {
        id: "producto-sin-foto",
        imgURL: null,
        title: "Mesa Sin Foto",
        description: "Producto de prueba sin imágenes",
        basePrice: 50,
        taxRate: 21,
        stock: 10,
      },
    ]);

    // Cuando: un visitante abre la tienda
    renderWithProviders(<CatalogPage />);

    // Entonces: el producto sale igual, con su nombre...
    expect(screen.getByRole("heading", { name: "Mesa Sin Foto" })).toBeInTheDocument();
    // ...sin ninguna imagen rota...
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    // ...y con el sustituto genérico en su lugar
    expect(screen.getByText("No existe imagen")).toBeInTheDocument();
  });

  it("Escenario: Tienda sin productos", () => {
    // Dado: no hay ningún producto activo (la API devuelve una lista vacía)
    mockProducts([]);

    // Cuando: un visitante abre la tienda
    renderWithProviders(<CatalogPage />);

    // Entonces: ve el mensaje y ninguna tarjeta de producto
    expect(screen.getByText("Todavía no hay productos")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("Catalog pagination and sorting", () => {
  // The three products of the sorting scenarios (prices without VAT; with VAT: 121 €, 24,19 € and 847 €)
  const threeProducts: Product[] = [
    { ...createProducts(1)[0], id: "chair", title: "Silla Nora", basePrice: 100 },
    { ...createProducts(1)[0], id: "lamp", title: "Lámpara Syltherine", basePrice: 19.99 },
    { ...createProducts(1)[0], id: "sofa", title: "Sofá Lolito", basePrice: 700 },
  ];

  it("Scenario: First page with 16 products", () => {
    // Given: there are 29 active products
    mockProducts(createProducts(29));

    // When: a visitor opens the shop
    renderWithProviders(<CatalogPage />);

    // Then: they see 16 products, the results text and the page buttons 1 and 2 (no 3)
    expect(titlesOnScreen()).toHaveLength(16);
    expect(screen.getByText("Mostrando 1–16 de 29 resultados")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "3" })).not.toBeInTheDocument();
  });

  it("Scenario: Go to the second page", async () => {
    // Given: there are 29 active products and the visitor is on page 1
    const user = userEvent.setup();
    mockProducts(createProducts(29));
    renderWithProviders(<CatalogPage />);

    // When: they click the page 2 button
    await user.click(screen.getByRole("button", { name: "2" }));

    // Then: they see the remaining 13 (from 17 to 29) and the new results text
    expect(titlesOnScreen()).toHaveLength(13);
    expect(titlesOnScreen()[0]).toBe("Producto 17");
    expect(screen.getByText("Mostrando 17–29 de 29 resultados")).toBeInTheDocument();
  });

  it("Scenario: With 16 products or fewer there is no pagination", () => {
    // Given: there are 10 active products
    mockProducts(createProducts(10));

    // When: a visitor opens the shop
    renderWithProviders(<CatalogPage />);

    // Then: they see the 10 products and no page buttons
    expect(titlesOnScreen()).toHaveLength(10);
    expect(screen.queryByRole("navigation", { name: "Paginación" })).not.toBeInTheDocument();
  });

  it("Scenario: Sort by price from lowest to highest", async () => {
    // Given: Silla Nora (121 €), Lámpara Syltherine (24,19 €) and Sofá Lolito (847 €)
    const user = userEvent.setup();
    mockProducts(threeProducts);
    renderWithProviders(<CatalogPage />);

    // When: they choose «Precio: de menor a mayor»
    await user.selectOptions(screen.getByLabelText("Ordenar por"), "Precio: de menor a mayor");

    // Then: the page asks the API for that order and shows the products in that order
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      sort: "price_asc",
      categoryIds: [],
    });
    expect(titlesOnScreen()).toEqual(["Lámpara Syltherine", "Silla Nora", "Sofá Lolito"]);
  });

  it("Scenario: Sort by price from highest to lowest", async () => {
    // Given: the same three products
    const user = userEvent.setup();
    mockProducts(threeProducts);
    renderWithProviders(<CatalogPage />);

    // When: they choose «Precio: de mayor a menor»
    await user.selectOptions(screen.getByLabelText("Ordenar por"), "Precio: de mayor a menor");

    // Then: the page asks for that order and shows the most expensive first
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      sort: "price_desc",
      categoryIds: [],
    });
    expect(titlesOnScreen()).toEqual(["Sofá Lolito", "Silla Nora", "Lámpara Syltherine"]);
  });

  it("Scenario: The order is kept between pages", async () => {
    // Given: 29 products with different prices and the visitor chose «de menor a mayor»
    const user = userEvent.setup();
    const products = createProductsWithPrices(29);
    mockProducts(products);
    renderWithProviders(<CatalogPage />);
    await user.selectOptions(screen.getByLabelText("Ordenar por"), "Precio: de menor a mayor");
    const page1Titles = titlesOnScreen();
    const lastOfPage1 = page1Titles[page1Titles.length - 1];

    // When: they go to page 2
    await user.click(screen.getByRole("button", { name: "2" }));

    // Then: the page asks for page 2 WITH the order, and the first one costs the same or more
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 2,
      sort: "price_asc",
      categoryIds: [],
    });
    const firstOfPage2 = titlesOnScreen()[0];
    expect(priceOf(products, firstOfPage2)).toBeGreaterThanOrEqual(priceOf(products, lastOfPage1));
  });

  it("Scenario: Changing the order goes back to page 1", async () => {
    // Given: 29 products with different prices and the visitor is on page 2
    const user = userEvent.setup();
    const products = createProductsWithPrices(29);
    mockProducts(products);
    renderWithProviders(<CatalogPage />);
    await user.click(screen.getByRole("button", { name: "2" }));

    // When: they choose «Precio: de mayor a menor»
    await user.selectOptions(screen.getByLabelText("Ordenar por"), "Precio: de mayor a menor");

    // Then: they are back on page 1, with the most expensive product first
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      sort: "price_desc",
      categoryIds: [],
    });
    expect(screen.getByText("Mostrando 1–16 de 29 resultados")).toBeInTheDocument();
    const mostExpensive = Math.max(...products.map((product) => product.basePrice));
    expect(priceOf(products, titlesOnScreen()[0])).toBe(mostExpensive);
  });
});

describe("Catalog category filter", () => {
  const categories = [
    { id: "c0000000-0000-4000-8000-000000000001", name: "Sillas" },
    { id: "c0000000-0000-4000-8000-000000000002", name: "Mesas" },
    { id: "c0000000-0000-4000-8000-000000000003", name: "Sofás" },
    { id: "c0000000-0000-4000-8000-000000000004", name: "Lámparas" },
    { id: "c0000000-0000-4000-8000-000000000005", name: "Dormitorio" },
    { id: "c0000000-0000-4000-8000-000000000006", name: "Decoración" },
  ];
  const chairsId = categories[0].id;
  const sofasId = categories[2].id;

  beforeEach(() => {
    vi.mocked(useGetCategoriesQuery).mockReturnValue({ data: categories } as never);
  });

  async function applyCategories(user: ReturnType<typeof userEvent.setup>, names: string[]) {
    await user.click(screen.getByRole("button", { name: /Filtros/ }));
    for (const name of names) {
      await user.click(screen.getByRole("checkbox", { name }));
    }
    await user.click(screen.getByRole("button", { name: "Ver productos" }));
  }

  it("Scenario: View the list of categories", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);

    // Cuando
    await user.click(screen.getByRole("button", { name: /Filtros/ }));

    // Entonces
    const modal = screen.getByRole("dialog", { name: "Filtrar productos" });
    expect(within(modal).getAllByRole("checkbox")).toHaveLength(6);
    for (const category of categories) {
      expect(within(modal).getByRole("checkbox", { name: category.name })).toBeInTheDocument();
    }
  });

  it("Scenario: View a category", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);

    // Cuando
    await applyCategories(user, ["Sillas"]);

    // Entonces
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [chairsId] });
    expect(screen.getByRole("button", { name: "Quitar Sillas" })).toBeInTheDocument();
  });

  it("Scenario: Choose several categories", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);

    // Cuando
    await applyCategories(user, ["Sillas", "Sofás"]);

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      categoryIds: [chairsId, sofasId],
    });
    expect(screen.getByRole("button", { name: "Quitar Sillas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Sofás" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Filtros/ })).toHaveTextContent("2");
  });

  it("Scenario: Remove a category from its chip", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);
    await applyCategories(user, ["Sillas", "Sofás"]);

    // Cuando
    await user.click(screen.getByRole("button", { name: "Quitar Sofás" }));

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [chairsId] });
    expect(screen.queryByRole("button", { name: "Quitar Sofás" })).not.toBeInTheDocument();
  });

  it("Scenario: Clear the filters", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);
    await applyCategories(user, ["Sillas", "Sofás"]);

    // Cuando
    await user.click(screen.getByRole("button", { name: "Limpiar todo" }));

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [] });
    expect(screen.queryByRole("button", { name: /^Quitar/ })).not.toBeInTheDocument();
  });

  it("Scenario: Close the modal without applying", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />);
    await user.click(screen.getByRole("button", { name: /Filtros/ }));
    await user.click(screen.getByRole("checkbox", { name: "Mesas" }));

    // Cuando
    await user.click(screen.getByRole("button", { name: "Cerrar" }));

    // Entonces
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [] });
    expect(screen.queryByRole("button", { name: "Quitar Mesas" })).not.toBeInTheDocument();
  });

  it("Scenario: Categories without active products", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts([]);
    renderWithProviders(<CatalogPage />);

    // Cuando
    await applyCategories(user, ["Decoración"]);

    // Entonces
    expect(screen.getByText("No hay productos en estas categorías")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("Catalog product cards", () => {
  it("Scenario: Out-of-stock product in the catalog", () => {
    // Dado
    const [stool, chair] = createProducts(2);
    mockProducts([{ ...stool, title: "Taburete Lolito", stock: 0 }, chair]);

    // Cuando
    renderWithProviders(<CatalogPage />);

    // Entonces
    const [stoolCard, chairCard] = screen.getAllByRole("article");
    expect(within(stoolCard).getByText("Agotado")).toBeInTheDocument();
    expect(within(chairCard).queryByText("Agotado")).not.toBeInTheDocument();
  });

  it("Scenario: Open a product from the catalog", () => {
    // Dado
    mockProducts(createProducts(1));

    // Cuando
    renderWithProviders(<CatalogPage />);

    // Entonces
    expect(screen.getByRole("link", { name: /Producto 1/ })).toHaveAttribute(
      "href",
      "/products/id-1",
    );
  });
});

describe("Catalog search", () => {
  it("Scenario: Search for part of the name", () => {
    // Dado
    mockProducts([{ ...createProducts(1)[0], title: "Silla Nora" }]);

    // Cuando
    renderWithProviders(<CatalogPage />, "/?search=nor");

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({
      page: 1,
      categoryIds: [],
      search: "nor",
    });
    expect(screen.getByText("Búsqueda: nor")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Silla Nora" })).toBeInTheDocument();
  });

  it("Scenario: Search with no results", () => {
    // Dado
    mockProducts([]);

    // Cuando
    renderWithProviders(<CatalogPage />, "/?search=frigorífico");

    // Entonces
    expect(
      screen.getByText('No hay productos que coincidan con "frigorífico"'),
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("Scenario: Empty search", () => {
    // Dado
    mockProducts(createProducts(3));

    // Cuando
    renderWithProviders(<CatalogPage />, "/");

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [] });
    expect(screen.queryByRole("button", { name: "Quitar búsqueda" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("Scenario: Remove the search from its chip", async () => {
    // Dado
    const user = userEvent.setup();
    mockProducts(createProducts(3));
    renderWithProviders(<CatalogPage />, "/?search=nor");

    // Cuando
    await user.click(screen.getByRole("button", { name: "Quitar búsqueda" }));

    // Entonces
    expect(useGetProductsQuery).toHaveBeenLastCalledWith({ page: 1, categoryIds: [] });
    expect(screen.queryByText("Búsqueda: nor")).not.toBeInTheDocument();
  });
});
