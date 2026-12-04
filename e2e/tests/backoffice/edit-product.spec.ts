import type { Page, Response } from "@playwright/test";
import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "Silla Nora" in the seed: 100 € without VAT
const NORA = { id: "d0000000-0000-4000-8000-000000000001", sku: "FUR-SIL-001", basePrice: 100 };
const API_URL = "http://localhost:3000/api/v1";
const SHOP_URL = "http://localhost:5173";

// Opens the shop and clicks «Siguiente» until the API sends the product
// (copied from openCatalogPageWithProduct in tests/shop/catalog.spec.ts)
async function openShopPageWithProduct(page: Page, productName: string) {
  const isProductsAnswer = (response: Response) => response.url().includes("/products?");
  let answer = page.waitForResponse(isProductsAnswer);
  await page.goto(SHOP_URL);
  let products: { title: string }[] = (await (await answer).json()).products;

  while (!products.some((product) => product.title === productName)) {
    answer = page.waitForResponse(isProductsAnswer);
    await page.getByRole("button", { name: "Siguiente" }).click();
    products = (await (await answer).json()).products;
  }
}

// FUR-47 Editar un producto
test.describe("FUR-47 Edit a product", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // Puts back the seed price, so the shop tests still see 121,00 €.
  // afterEach also runs when the test fails.
  test.afterEach(async ({ page }) => {
    await page.goto("/products"); // back to the backoffice, where the token is saved
    const token = await page.evaluate(() => localStorage.getItem("backoffice-token"));
    const response = await page.request.patch(`${API_URL}/admin/products/${NORA.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { basePrice: NORA.basePrice },
    });
    expect(response.ok()).toBe(true);
  });

  test("Change the price", async ({ page }) => {
    // Cuando Luis cambia el precio de la "Silla Nora" a 120 € sin IVA
    await page.getByLabel("Buscar:").fill(NORA.sku);
    await page.getByRole("link", { name: "Editar Silla Nora" }).click();
    await expect(page).toHaveURL(`/products/${NORA.id}/edit`);
    await page.getByLabel("Precio sin IVA").fill("120");
    await page.getByRole("button", { name: "Guardar cambios" }).click();

    // Entonces vuelve al listado y la "Silla Nora" aparece con el precio nuevo
    await expect(page).toHaveURL("/products");
    await page.getByLabel("Buscar:").fill(NORA.sku);
    const row = page.getByRole("row").filter({ hasText: NORA.sku });
    await expect(row).toContainText("120,00 €");

    // Y la tienda muestra la "Silla Nora" a 145,20 € (120 € + 21 % de IVA)
    await openShopPageWithProduct(page, "Silla Nora");
    const chair = page.getByRole("article").filter({ hasText: "Silla Nora" });
    await expect(chair).toContainText(/145,20\s€/); // \s: the space before € is a special one
  });
});
