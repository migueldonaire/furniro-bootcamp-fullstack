import { expect, test } from "../fixtures";

test.describe("FUR-150 Shop header and footer", () => {
  test("See the header on a computer", async ({ page }) => {
    // Dado que el visitante está en un ordenador (Desktop Chrome: 1280 px de ancho)
    // Cuando abre la tienda
    await page.goto("/");

    // Entonces ve el logo, el menú y los iconos en la cabecera
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Furniro" })).toBeVisible();
    for (const name of ["Inicio", "Tienda", "Sobre nosotros", "Contacto"]) {
      await expect(header.getByRole("link", { name })).toBeVisible();
    }
    await expect(header.getByRole("link", { name: "Entrar" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Buscar" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Favoritos" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Carrito" })).toBeVisible();
  });
  test("Go to the catalog from the logo", async ({ page }) => {
    // Dado que el visitante está en el carrito
    await page.goto("/cart");

    // Cuando pulsa el logo
    await page.getByRole("banner").getByRole("link", { name: "Furniro" }).click();

    // Entonces vuelve al catálogo
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("article").first()).toBeVisible();
  });
  test("See how many products are in the cart", async ({ page }) => {
    // Dado que el visitante añade 2 "Silla Nora" al carrito
    await page.goto("/products/d0000000-0000-4000-8000-000000000001");
    await page.getByLabel("Cantidad").fill("2");
    await page.getByRole("button", { name: "Añadir al carrito" }).click();

    // Cuando mira la cabecera
    const cartLink = page.getByRole("banner").getByRole("link", { name: "Carrito" });

    // Entonces el icono del carrito muestra 2
    await expect(cartLink).toHaveText("2");
  });
  test("Go to the cart from the header", async ({ page }) => {
    // Dado que el visitante está en el catálogo
    await page.goto("/");

    // Cuando pulsa el icono del carrito
    await page.getByRole("banner").getByRole("link", { name: "Carrito" }).click();

    // Entonces ve la página del carrito
    await expect(page).toHaveURL("/cart");
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();
  });
  test("See the footer", async ({ page }) => {
    // Dado que el visitante está en la tienda
    // Cuando abre la tienda
    await page.goto("/");

    // Entonces ve el pie con la marca, la dirección, las columnas y el copyright
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("heading", { name: "Furniro." })).toBeVisible();
    await expect(
      footer.getByText("400 University Drive Suite 200 Coral Gables, FL 33134 USA"),
    ).toBeVisible();
    for (const title of ["Enlaces", "Ayuda", "Newsletter"]) {
      await expect(footer.getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(footer.getByRole("button", { name: "Suscribirse" })).toBeVisible();
    await expect(footer.getByText("© 2026 Furniro. Todos los derechos reservados.")).toBeVisible();
  });
  test("Header and footer on a phone", async ({ page }) => {
    // Dado que el visitante está en un móvil (375 px de ancho)
    await page.setViewportSize({ width: 375, height: 800 });

    // Cuando abre la tienda
    await page.goto("/");

    // Entonces ve el logo, el menú y el carrito en la cabecera
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Furniro" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Inicio" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Carrito" })).toBeVisible();
    // Y ve el pie
    await expect(
      page.getByRole("contentinfo").getByRole("heading", { name: "Furniro." }),
    ).toBeVisible();
    // Y la página no se sale por los lados
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth).toBeLessThanOrEqual(375);
  });
});
