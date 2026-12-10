import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// Other tests create products, so these tests look for products of the seed instead of counting rows.

// FUR-45 Ver el listado de productos en el backoffice (and the search of FUR-115)
test.describe("FUR-45 Products list in the backoffice", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("See all the products", async ({ page }) => {
    // Dado que hay productos (los del seed y los que creen otros tests)
    // Cuando Luis abre el listado de productos
    await page.goto("/products");

    // Entonces ve la tabla con nombre, categoría, precio sin IVA, stock y estado
    await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
    for (const column of ["Nombre", "Categoría", "Precio sin IVA", "Stock", "Estado"]) {
      await expect(page.getByRole("columnheader", { name: column })).toBeVisible();
    }

    // Con productos y su SKU
    await expect(page.getByRole("row").filter({ hasText: "SKU: FUR-" }).first()).toBeVisible();

    // Y la paginación, porque hay más productos de los que caben en una página
    await expect(page.getByRole("navigation", { name: "Paginación" })).toBeVisible();
  });

  test("Filter by status", async ({ page }) => {
    // Dado que hay productos activos y desactivados (seed)
    await page.goto("/products");
    const productRows = page.getByRole("row").filter({ hasText: "SKU:" });

    // Cuando Luis filtra por "Desactivados"
    await page.getByLabel("Estado:").selectOption({ label: "Desactivados" });

    // Entonces ve la "Manta Miel" (el desactivado más reciente del seed)
    await expect(productRows.filter({ hasText: "Manta Miel" })).toBeVisible();
    // Y ningún producto activo
    await expect(productRows.filter({ hasText: /\bActivo\b/ })).toHaveCount(0);
  });

  test("Search by name or SKU", async ({ page }) => {
    await page.goto("/products");
    const productRows = page.getByRole("row").filter({ hasText: "SKU:" });

    // Cuando Luis busca "nora" (en minúsculas y solo una parte del nombre)
    await page.getByLabel("Buscar:").fill("nora");

    // Entonces solo ve la "Silla Nora"
    await expect(productRows).toHaveCount(1);
    await expect(productRows).toContainText("Silla Nora");
    await expect(productRows).toContainText("FUR-SIL-001");

    // Cuando busca el SKU "FUR-SOF-014"
    await page.getByLabel("Buscar:").fill("FUR-SOF-014");

    // Entonces solo ve el "Sofá Tortuga", que también sale aunque esté desactivado
    await expect(productRows).toContainText("Sofá Tortuga");
    await expect(productRows).toHaveCount(1);
    await expect(productRows).toContainText("Desactivado");
  });
});
