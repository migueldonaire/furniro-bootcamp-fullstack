import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Pool } from "pg";
import type { ProductDetailRow, ProductRow } from "./product";
import { ProductsService } from "./products.service";

describe("Catalog (API)", () => {
  const fakePool = { query: jest.fn<Promise<{ rows: unknown[] }>, [string, unknown[]?]>() };
  const productsService = new ProductsService(fakePool as unknown as Pool);

  beforeEach(() => fakePool.query.mockReset()); // each test starts from scratch

  it("Scenario: View products without logging in", async () => {
    // Given: the database returns 29 active products at 100 € before VAT
    const rows: ProductRow[] = Array.from({ length: 29 }, (_, i) => ({
      id: `id-${i + 1}`,
      name: `Product ${i + 1}`,
      description: "Test description",
      base_price: "100.00", // pg sends NUMERIC values as text
      tax_rate: "21.00",
      stock: 10,
      url: `https://example.com/product-${i + 1}.jpg`,
    }));
    fakePool.query.mockResolvedValue({ rows });

    // When: the products are requested (no token: the endpoint is public)
    const { products } = await productsService.findAll();

    // Then: all 29 arrive, in camelCase and with prices as numbers (before VAT)
    expect(products).toHaveLength(29);
    expect(products[0]).toEqual({
      id: "id-1",
      imgURL: "https://example.com/product-1.jpg",
      title: "Product 1",
      description: "Test description",
      basePrice: 100, // a number, not "100.00": the web does the maths with it
      taxRate: 21,
      stock: 10,
    });

    // And the query asks only for active products and only the main image
    const sql = fakePool.query.mock.calls[0][0]; // the SQL that was sent
    expect(sql).toContain("status = 'ACTIVE'");
    expect(sql).toContain("is_primary");
  });

  it("Scenario: Product without an image", async () => {
    // Given: a product with no images (the LEFT JOIN returns url: null)
    const row: ProductRow = {
      id: "product-without-image",
      name: "Table Without Image",
      description: "Test product without images",
      base_price: "50.00",
      tax_rate: "21.00",
      stock: 10,
      url: null,
    };
    fakePool.query.mockResolvedValue({ rows: [row] });

    // When: the products are requested
    const { products } = await productsService.findAll();

    // Then: the product comes back the same, but without an image (imgURL is null)
    expect(products).toHaveLength(1);
    expect(products[0].title).toBe("Table Without Image");
    expect(products[0].imgURL).toBeNull();
  });

  it("Scenario: Newest products come first", async () => {
    // Given: the database returns 3 products already sorted (newest first)
    const rows: ProductRow[] = ["new", "middle", "old"].map((name) => ({
      id: `id-${name}`,
      name: `Product ${name}`,
      description: "Test description",
      base_price: "100.00",
      tax_rate: "21.00",
      stock: 10,
      url: null,
    }));
    fakePool.query.mockResolvedValue({ rows });

    // When: the products are requested
    const { products } = await productsService.findAll();

    // Then: the service keeps the order the database gives it
    expect(products.map((product) => product.title)).toEqual([
      "Product new",
      "Product middle",
      "Product old",
    ]);

    // And the query sorts by creation date (newest first) and, on a tie, by id
    const sql = fakePool.query.mock.calls[0][0]; // the SQL that was sent
    expect(sql).toContain("ORDER BY p.created_at DESC, p.id");
  });

  const makeRows = (n: number): ProductRow[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `id-${i + 1}`,
      name: `Product ${i + 1}`,
      description: "Test description",
      base_price: "100.00",
      tax_rate: "21.00",
      stock: 10,
      url: null,
    }));

  it("Scenario: Out-of-stock product in the catalog", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ ...makeRows(1)[0], name: "Taburete Lolito", stock: 0 }] })
      .mockResolvedValueOnce({ rows: [{ total: "1" }] });

    // Cuando
    const { products } = await productsService.findAll();

    // Entonces
    expect(products[0].stock).toBe(0);
    expect(fakePool.query.mock.calls[0][0]).toContain("p.stock");
  });

  const priceWithVat = "p.base_price * (1 + p.tax_rate / 100)";

  it("Scenario: First page with 16 products", async () => {
    // Given: 29 active products; the database returns the first 16 and the COUNT
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(16) })
      .mockResolvedValueOnce({ rows: [{ total: "29" }] });

    // When: a visitor opens page 1
    const result = await productsService.findAll(1);

    // Then: 16 products and a total of 29 (LIMIT 16 OFFSET 0)
    expect(result.products).toHaveLength(16);
    expect(result.total).toBe(29);
    expect(fakePool.query.mock.calls[0][1]).toEqual([16, 0, null, null]);
  });

  it("Scenario: Go to the second page", async () => {
    // Given: 29 active products; the database returns the remaining 13
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(13) })
      .mockResolvedValueOnce({ rows: [{ total: "29" }] });

    // When: a visitor goes to page 2
    const result = await productsService.findAll(2);

    // Then: 13 products and a total of 29 (LIMIT 16 OFFSET 16)
    expect(result.products).toHaveLength(13);
    expect(result.total).toBe(29);
    expect(fakePool.query.mock.calls[0][1]).toEqual([16, 16, null, null]);
  });

  it("Scenario: Sort by price from low to high", async () => {
    // Given: the database returns some products
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(3) })
      .mockResolvedValueOnce({ rows: [{ total: "3" }] });

    // When: a visitor sorts by price from low to high
    await productsService.findAll(1, "price_asc");

    // Then: the query sorts by the price with VAT, ascending
    expect(fakePool.query.mock.calls[0][0]).toContain(`ORDER BY ${priceWithVat} ASC`);
  });

  it("Scenario: Sort by price from high to low", async () => {
    // Given: the database returns some products
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(3) })
      .mockResolvedValueOnce({ rows: [{ total: "3" }] });

    // When: a visitor sorts by price from high to low
    await productsService.findAll(1, "price_desc");

    // Then: the query sorts by the price with VAT, descending
    expect(fakePool.query.mock.calls[0][0]).toContain(`ORDER BY ${priceWithVat} DESC`);
  });

  it("Scenario: The order is kept between pages", async () => {
    // Given: 29 active products, sorted by price from low to high
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(13) })
      .mockResolvedValueOnce({ rows: [{ total: "29" }] });

    // When: a visitor goes to page 2
    await productsService.findAll(2, "price_asc");

    // Then: page 2 keeps the same order and skips the first 16
    const [sql, params] = fakePool.query.mock.calls[0];
    expect(sql).toContain(`ORDER BY ${priceWithVat} ASC`);
    expect(params).toEqual([16, 16, null, null]);
  });

  const chairsId = "c0000000-0000-4000-8000-000000000001";
  const sofasId = "c0000000-0000-4000-8000-000000000003";
  const decorationId = "c0000000-0000-4000-8000-000000000006";

  it("Scenario: View a category", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ total: "1" }] })
      .mockResolvedValueOnce({ rows: makeRows(5) })
      .mockResolvedValueOnce({ rows: [{ total: "5" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, [chairsId]);

    // Entonces
    expect(result.products).toHaveLength(5);
    expect(result.total).toBe(5);
    const [sql, params] = fakePool.query.mock.calls[1];
    expect(sql).toContain("p.category_id = ANY($3::uuid[])");
    expect(params).toEqual([16, 0, [chairsId], null]);
    expect(fakePool.query.mock.calls[2][1]).toEqual([[chairsId], null]);
  });

  it("Scenario: Choose several categories", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ total: "2" }] })
      .mockResolvedValueOnce({ rows: makeRows(8) })
      .mockResolvedValueOnce({ rows: [{ total: "8" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, [chairsId, sofasId]);

    // Entonces
    expect(result.total).toBe(8);
    expect(fakePool.query.mock.calls[1][1]).toEqual([16, 0, [chairsId, sofasId], null]);
    expect(fakePool.query.mock.calls[2][1]).toEqual([[chairsId, sofasId], null]);
  });

  it("Scenario: Categories without active products", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ total: "1" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ total: "0" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, [decorationId]);

    // Entonces
    expect(result).toEqual({ products: [], total: 0 });
    expect(fakePool.query.mock.calls[1][0]).toContain("p.status = 'ACTIVE'");
  });

  it("Scenario: Category that does not exist", async () => {
    // Dado
    const unknownId = "c0000000-0000-4000-8000-000000000099";
    fakePool.query.mockResolvedValueOnce({ rows: [{ total: "1" }] });

    // Cuando
    const request = productsService.findAll(1, undefined, [chairsId, unknownId]);

    // Entonces
    await expect(request).rejects.toThrow(BadRequestException);
    expect(fakePool.query.mock.calls[0][0]).toContain("FROM categories");
    expect(fakePool.query).toHaveBeenCalledTimes(1);
  });

  it("Scenario: Search for part of the name", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ ...makeRows(1)[0], name: "Silla Nora" }] })
      .mockResolvedValueOnce({ rows: [{ total: "1" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, undefined, "nor");

    // Entonces
    expect(result.products[0].title).toBe("Silla Nora");
    const [sql, params] = fakePool.query.mock.calls[0];
    expect(sql).toContain("unaccent(p.name) ILIKE unaccent($4)");
    expect(params).toEqual([16, 0, null, "%nor%"]);
    expect(fakePool.query.mock.calls[1][1]).toEqual([null, "%nor%"]);
  });

  it("Scenario: Search without capitals or accents", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ ...makeRows(1)[0], name: "Sofá Asgaard" }] })
      .mockResolvedValueOnce({ rows: [{ total: "1" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, undefined, "SOFA");

    // Entonces
    expect(result.products[0].title).toBe("Sofá Asgaard");
    const [sql, params] = fakePool.query.mock.calls[0];
    expect(sql).toContain("ILIKE");
    expect(sql).toContain("unaccent");
    expect(params?.[3]).toBe("%SOFA%");
  });

  it("Scenario: Search with no results", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ total: "0" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, undefined, "frigorífico");

    // Entonces
    expect(result).toEqual({ products: [], total: 0 });
    expect(fakePool.query.mock.calls[0][1]?.[3]).toBe("%frigorífico%");
  });

  it("Scenario: Inactive products are not found", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ total: "0" }] });

    // Cuando
    await productsService.findAll(1, undefined, undefined, "syltherine");

    // Entonces
    expect(fakePool.query.mock.calls[0][0]).toContain("p.status = 'ACTIVE'");
    expect(fakePool.query.mock.calls[1][0]).toContain("status = 'ACTIVE'");
  });

  it.each(["", "   "])("Scenario: Empty search (%j)", async (search) => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: makeRows(16) })
      .mockResolvedValueOnce({ rows: [{ total: "74" }] });

    // Cuando
    const result = await productsService.findAll(1, undefined, undefined, search);

    // Entonces
    expect(result.total).toBe(74);
    expect(fakePool.query.mock.calls[0][1]).toEqual([16, 0, null, null]);
  });

  it.each([
    ["50%", String.raw`%50\%%`],
    ["a_b", String.raw`%a\_b%`],
  ])("Scenario: Search with special characters (%s)", async (search, pattern) => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ total: "0" }] });

    // Cuando
    await productsService.findAll(1, undefined, undefined, search);

    // Entonces
    expect(fakePool.query.mock.calls[0][1]?.[3]).toBe(pattern);
  });

  const chairNoraRow: ProductDetailRow = {
    id: "d0000000-0000-4000-8000-000000000001",
    name: "Silla Nora",
    description: "Silla de diseño con asiento envolvente blanco y patas de madera.",
    sku: "FUR-SIL-001",
    category_name: "Sillas",
    base_price: "100.00",
    tax_rate: "21.00",
    stock: 5,
  };

  it("Scenario: View the product page", async () => {
    // Dado
    fakePool.query
      .mockResolvedValueOnce({ rows: [chairNoraRow] })
      .mockResolvedValueOnce({ rows: [{ url: "nora-1.jpg" }, { url: "nora-2.jpg" }] });

    // Cuando
    const product = await productsService.findOne(chairNoraRow.id);

    // Entonces
    expect(product).toEqual({
      id: chairNoraRow.id,
      title: "Silla Nora",
      description: chairNoraRow.description,
      sku: "FUR-SIL-001",
      categoryName: "Sillas",
      basePrice: 100,
      taxRate: 21,
      stock: 5,
      images: ["nora-1.jpg", "nora-2.jpg"],
    });
    const [sql, params] = fakePool.query.mock.calls[0];
    expect(sql).toContain("p.status = 'ACTIVE'");
    expect(params).toEqual([chairNoraRow.id]);
    expect(fakePool.query.mock.calls[1][0]).toContain("ORDER BY is_primary DESC, sort_order");
  });

  it("Scenario: Product without images", async () => {
    // Dado
    const tableId = "d0000000-0000-4000-8000-000000000006";
    fakePool.query
      .mockResolvedValueOnce({ rows: [{ ...chairNoraRow, id: tableId, name: "Mesa Asgaard" }] })
      .mockResolvedValueOnce({ rows: [] });

    // Cuando
    const product = await productsService.findOne(tableId);

    // Entonces
    expect(product.title).toBe("Mesa Asgaard");
    expect(product.images).toEqual([]);
  });

  it("Scenario: Out-of-stock product", async () => {
    // Dado
    const stoolId = "d0000000-0000-4000-8000-000000000003";
    fakePool.query
      .mockResolvedValueOnce({
        rows: [{ ...chairNoraRow, id: stoolId, name: "Taburete Lolito", stock: 0 }],
      })
      .mockResolvedValueOnce({ rows: [] });

    // Cuando
    const product = await productsService.findOne(stoolId);

    // Entonces
    expect(product.stock).toBe(0);
  });

  it("Scenario: Inactive or missing product", async () => {
    // Dado
    const lampId = "d0000000-0000-4000-8000-000000000015";
    fakePool.query.mockResolvedValueOnce({ rows: [] });

    // Cuando
    const request = productsService.findOne(lampId);

    // Entonces
    await expect(request).rejects.toThrow(NotFoundException);
    expect(fakePool.query).toHaveBeenCalledTimes(1);
  });
});
