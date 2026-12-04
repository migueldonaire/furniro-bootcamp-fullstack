import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "Silla Nora" in the seed: 100 € without VAT
const NORA = { id: "d0000000-0000-4000-8000-000000000001", sku: "FUR-SIL-001", basePrice: 100 };
const API_URL = "http://localhost:3000/api/v1";

// FUR-47 Editar un producto
test.describe("FUR-47 Editar un producto", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // Puts back the seed price, so the shop tests still see 100 €.
  // afterEach also runs when the test fails.
  test.afterEach(async ({ page }) => {
    const token = await page.evaluate(() => localStorage.getItem("backoffice-token"));
    const response = await page.request.patch(`${API_URL}/admin/products/${NORA.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { basePrice: NORA.basePrice },
    });
    expect(response.ok()).toBe(true);
  });

  test("Cambiar el precio", async ({ page }) => {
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
  });
});
