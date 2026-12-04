import type { Page, Response } from "@playwright/test";
import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "Silla Nora" in the seed: active
const NORA = { id: "d0000000-0000-4000-8000-000000000001", sku: "FUR-SIL-001" };
const API_URL = "http://localhost:3000/api/v1";
const SHOP_URL = "http://localhost:5173";

// Opens the shop and goes through all the pages of the catalog.
// Returns the names of all the products the shop shows.
// It reads the answers of the API ({ products, total }) to know when it has seen them all.
async function allShopProductNames(page: Page): Promise<string[]> {
  const isProductsAnswer = (response: Response) => response.url().includes("/products?");
  let answer = page.waitForResponse(isProductsAnswer);
  await page.goto(SHOP_URL);

  const names: string[] = [];
  for (;;) {
    const { products, total } = (await (await answer).json()) as {
      products: { title: string }[];
      total: number;
    };
    names.push(...products.map((product) => product.title));
    if (names.length >= total) return names;

    answer = page.waitForResponse(isProductsAnswer);
    await page.getByRole("button", { name: "Siguiente" }).click();
  }
}

// FUR-48 Activar o desactivar un producto
test.describe("FUR-48 Activate or deactivate a product", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // Activates the "Silla Nora" again, as in the seed, so the other tests still see it.
  // afterEach also runs when the test fails.
  test.afterEach(async ({ page }) => {
    await page.goto("/products"); // back to the backoffice, where the token is saved
    const token = await page.evaluate(() => localStorage.getItem("backoffice-token"));
    const response = await page.request.patch(`${API_URL}/admin/products/${NORA.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { status: "ACTIVE" },
    });
    expect(response.ok()).toBe(true);
  });

  test("Deactivate", async ({ page }) => {
    // Cuando Luis desactiva la "Silla Nora"
    await page.getByLabel("Buscar:").fill(NORA.sku);
    await page.getByRole("button", { name: "Desactivar Silla Nora" }).click();

    // Entonces en el backoffice sale como desactivada (y ahora se puede activar)
    const row = page.getByRole("row").filter({ hasText: NORA.sku });
    await expect(row).toContainText("Desactivado");
    await expect(page.getByRole("button", { name: "Activar Silla Nora" })).toBeVisible();

    // Y la "Silla Nora" no aparece en ninguna página de la tienda
    const shopProducts = await allShopProductNames(page);
    expect(shopProducts).not.toContain("Silla Nora");
  });
});
