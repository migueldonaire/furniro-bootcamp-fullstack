import { type Page, type Response } from "@playwright/test";
import { expect, test } from "../fixtures";

// The catalog shows 16 products per page, the newest first (FUR-112).
// Opens the shop and clicks «Siguiente» until the API sends the product.
// It reads the answer of the API to know when the new page has arrived.
async function openCatalogPageWithProduct(page: Page, productName: string) {
  const isProductsAnswer = (response: Response) => response.url().includes("/products?");
  let answer = page.waitForResponse(isProductsAnswer);
  await page.goto("/");
  let products: { title: string }[] = (await (await answer).json()).products;

  while (!products.some((product) => product.title === productName)) {
    answer = page.waitForResponse(isProductsAnswer);
    await page.getByRole("button", { name: "Siguiente" }).click();
    products = (await (await answer).json()).products;
  }
}

// FUR-32 Ver el catálogo de productos en la tienda
test.describe("FUR-32 Ver el catálogo de productos", () => {
  test("Ver productos sin iniciar sesión", async ({ page }) => {
    // Dado que hay 74 productos activos (seed)
    // Cuando un visitante abre la tienda
    await page.goto("/");

    // Entonces ve los productos (16 por página) con su foto principal, nombre y precio
    await expect(page.getByText(/Mostrando 1–16 de \d+ resultados/)).toBeVisible();
    const productCards = page.getByRole("article");
    await expect(productCards).toHaveCount(16);
    const firstCard = productCards.first();
    await expect(firstCard.getByRole("img")).toBeVisible();
    await expect(firstCard.getByRole("heading")).toBeVisible();
    await expect(firstCard).toContainText("€");
  });

  test("Los desactivados no salen", async ({ page }) => {
    // Dado que la "Lámpara Syltherine" está desactivada (seed)
    // Cuando un visitante abre la tienda
    await page.goto("/");

    // Entonces no la ve en ninguna página: solo cuentan los 74 activos
    await expect(page.getByText(/de \d+ resultados/)).toBeVisible();
    for (let pageNumber = 1; pageNumber <= 5; pageNumber++) {
      await page.getByRole("button", { name: String(pageNumber), exact: true }).click();
      await expect(page.getByRole("article").first()).toBeVisible();
      await expect(page.getByText("Lámpara Syltherine")).toHaveCount(0);
    }
  });

  test("Precio con IVA", async ({ page }) => {
    // Dado que la "Silla Nora" cuesta 100 € sin IVA con IVA 21 % (seed)
    // Cuando un visitante abre la tienda (y va a la página donde está la silla)
    await openCatalogPageWithProduct(page, "Silla Nora");

    // Entonces ve la "Silla Nora" a 121,00 €
    const chair = page.getByRole("article").filter({ hasText: "Silla Nora" });
    await expect(chair).toContainText(/121,00\s€/); // \s: the space before € is a special one
  });
});

test.describe("FUR-33 Filtrar el catálogo por categorías", () => {
  test("Ver una categoría", async ({ page }) => {
    // Dado
    await page.goto("/");
    await page.getByRole("button", { name: /Filtros/ }).click();

    // Cuando
    const modal = page.getByRole("dialog", { name: "Filtrar productos" });
    await modal.getByText("Sillas").click();
    await expect(modal.getByRole("checkbox", { name: "Sillas" })).toBeChecked();
    await page.getByRole("button", { name: "Ver productos" }).click();

    // Entonces
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Mostrando 1–12 de 12 resultados")).toBeVisible();
    await expect(page.getByRole("article").filter({ hasText: "Silla Nora" })).toBeVisible();
    await expect(page.getByText("Mesa Asgaard")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Quitar Sillas" })).toBeVisible();
  });
});

test.describe("FUR-112 Paginate the catalog and sort it by price", () => {
  test("Go to the second page", async ({ page }) => {
    // Dado
    await page.goto("/");
    await expect(page.getByText(/Mostrando 1–16 de \d+ resultados/)).toBeVisible();

    // Cuando
    await page.getByRole("button", { name: "2", exact: true }).click();

    // Entonces
    await expect(page.getByText(/Mostrando 17–32 de \d+ resultados/)).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(16);
  });

  test("Sort by price from low to high", async ({ page }) => {
    // Dado
    await page.goto("/");
    await expect(page.getByRole("article").first()).toBeVisible();

    // Cuando
    await page.getByLabel("Ordenar por").selectOption({ label: "Precio: de menor a mayor" });

    // Entonces
    const firstCard = page.getByRole("article").first();
    await expect(firstCard).toContainText("Vela Ámbar");
    await expect(firstCard).toContainText(/18,15\s€/);
  });

  test("Sort by price from high to low", async ({ page }) => {
    // Dado
    await page.goto("/");
    await expect(page.getByRole("article").first()).toBeVisible();

    // Cuando
    await page.getByLabel("Ordenar por").selectOption({ label: "Precio: de mayor a menor" });

    // Entonces
    const firstCard = page.getByRole("article").first();
    await expect(firstCard).toContainText("Sofá Atlas");
    await expect(firstCard).toContainText(/1681,90\s€/);
  });

  test("Changing the order goes back to page 1", async ({ page }) => {
    // Dado
    await page.goto("/");
    await page.getByRole("button", { name: "2", exact: true }).click();
    await expect(page.getByText(/Mostrando 17–32 de \d+ resultados/)).toBeVisible();

    // Cuando
    await page.getByLabel("Ordenar por").selectOption({ label: "Precio: de mayor a menor" });

    // Entonces
    await expect(page.getByText(/Mostrando 1–16 de \d+ resultados/)).toBeVisible();
    await expect(page.getByRole("article").first()).toContainText("Sofá Atlas");
  });
});
