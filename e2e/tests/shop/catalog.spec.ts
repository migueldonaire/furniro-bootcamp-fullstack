import { expect, test } from "../fixtures";

// FUR-32 Ver el catálogo de productos en la tienda
test.describe("FUR-32 Ver el catálogo de productos", () => {
  test("Ver productos sin iniciar sesión", async ({ page }) => {
    // Dado que hay 74 productos activos (seed)
    // Cuando un visitante abre la tienda
    await page.goto("/");

    // Entonces ve los 74 productos con su foto principal, nombre y precio
    const productCards = page.getByRole("article");
    await expect(productCards).toHaveCount(74);
    const chair = productCards.filter({ hasText: "Silla Nora" });
    await expect(chair.getByRole("img", { name: "Silla Nora" })).toBeVisible();
    await expect(chair.getByRole("heading", { name: "Silla Nora" })).toBeVisible();
    await expect(chair).toContainText("€");
  });

  test("Los desactivados no salen", async ({ page }) => {
    // Dado que la "Lámpara Syltherine" está desactivada (seed)
    // Cuando un visitante abre la tienda
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Silla Nora" })).toBeVisible();

    // Entonces no ve la "Lámpara Syltherine"
    await expect(page.getByText("Lámpara Syltherine")).toHaveCount(0);
  });

  test("Precio con IVA", async ({ page }) => {
    // Dado que la "Silla Nora" cuesta 100 € sin IVA con IVA 21 % (seed)
    // Cuando un visitante abre la tienda
    await page.goto("/");

    // Entonces ve la "Silla Nora" a 121,00 €
    const chair = page.getByRole("article").filter({ hasText: "Silla Nora" });
    await expect(chair).toContainText(/121,00\s€/); // \s: the space before € is a special one
  });
});
