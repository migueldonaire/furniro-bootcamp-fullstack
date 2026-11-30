import { Pool } from "pg";
import type { ProductRow } from "./product";
import { ProductsService } from "./products.service";

describe("Catalog (API)", () => {
  const fakePool = { query: jest.fn<Promise<{ rows: ProductRow[] }>, [string]>() };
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
      url: `https://example.com/product-${i + 1}.jpg`,
    }));
    fakePool.query.mockResolvedValue({ rows });

    // When: the products are requested (no token: the endpoint is public)
    const products = await productsService.findAll();

    // Then: all 29 arrive, in camelCase and with prices as numbers (before VAT)
    expect(products).toHaveLength(29);
    expect(products[0]).toEqual({
      id: "id-1",
      imgURL: "https://example.com/product-1.jpg",
      title: "Product 1",
      description: "Test description",
      basePrice: 100, // a number, not "100.00": the web does the maths with it
      taxRate: 21,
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
      url: null,
    };
    fakePool.query.mockResolvedValue({ rows: [row] });

    // When: the products are requested
    const products = await productsService.findAll();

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
      url: null,
    }));
    fakePool.query.mockResolvedValue({ rows });

    // When: the products are requested
    const products = await productsService.findAll();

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
});
