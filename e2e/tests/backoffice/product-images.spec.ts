import type { Page, Response } from "@playwright/test";
import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "Silla Nora" in the seed: 2 images, the 1st one is the primary
const NORA = {
  id: "d0000000-0000-4000-8000-000000000001",
  sku: "FUR-SIL-001",
  firstImageId: "e0000000-0000-4000-8000-000000000001",
};
const API_URL = "http://localhost:3000/api/v1";
const SHOP_URL = "http://localhost:5173";

// Opens the shop and clicks «Siguiente» until the API sends the product
// (copied from openShopPageWithProduct in edit-product.spec.ts)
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

// FUR-49 Añadir imágenes a un producto
test.describe("FUR-49 Product images", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // Makes the 1st image the primary one again, as in the seed, so the other tests still see it.
  // afterEach also runs when the test fails.
  test.afterEach(async ({ page }) => {
    await page.goto("/products"); // back to the backoffice, where the token is saved
    const token = await page.evaluate(() => localStorage.getItem("backoffice-token"));
    const response = await page.request.patch(
      `${API_URL}/admin/products/${NORA.id}/images/${NORA.firstImageId}/primary`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    expect(response.ok()).toBe(true);
  });

  test("Change the primary image", async ({ page }) => {
    // Dado que la "Silla Nora" tiene varias imágenes (en el seed, 2) y la principal es la 1.ª
    await page.getByLabel("Buscar:").fill(NORA.sku);
    await page.getByRole("link", { name: "Editar Silla Nora" }).click();
    await expect(page).toHaveURL(`/products/${NORA.id}/edit`);
    const secondImage = page.getByRole("listitem").filter({ has: page.getByAltText("Imagen 2") });
    await expect(secondImage).not.toContainText("Principal");

    // Cuando Luis marca la segunda como principal
    await page.getByRole("button", { name: "Marcar la imagen 2 como principal" }).click();

    // Entonces en el backoffice la segunda sale como principal
    await expect(secondImage).toContainText("Principal");

    // Y el catálogo de la tienda muestra la segunda imagen
    await openShopPageWithProduct(page, "Silla Nora");
    const chair = page.getByRole("article").filter({ hasText: "Silla Nora" });
    await expect(chair.getByRole("img")).toHaveAttribute("src", /silla-nora-2\.jpg$/);
  });
});
