import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-46 Crear un producto
test.describe("FUR-46 Crear un producto", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Alta correcta", async ({ page }) => {
    // SKU distinto en cada ejecución: el producto se queda en la base de datos
    // y el SKU es único, así el test se puede repetir sin borrar nada
    const sku = `FUR-SOF-E2E-${Date.now()}`;

    // Cuando Luis crea "Sofá Grifo", 400 € sin IVA, 3 unidades, categoría "Sofás"
    await page.getByRole("link", { name: "+ Agregar producto" }).click();
    await expect(page).toHaveURL("/products/new");
    await page.getByLabel("Nombre").fill("Sofá Grifo");
    await page.getByLabel("SKU").fill(sku);
    await page.getByLabel("Precio sin IVA").fill("400");
    await page.getByLabel("Stock").fill("3");
    await page.getByLabel("Categoría").selectOption({ label: "Sofás" });
    await page.getByRole("button", { name: "Crear Producto" }).click();

    // Entonces vuelve al listado y el producto aparece al buscar su SKU
    await expect(page).toHaveURL("/products");
    await page.getByLabel("Buscar:").fill(sku);
    await expect(page.getByText(sku)).toBeVisible();
    await expect(page.getByText("Sofá Grifo").first()).toBeVisible();
  });
});
