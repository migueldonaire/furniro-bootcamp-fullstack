import { ANA, expect, logInToShop, test } from "../fixtures";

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
    await expect(header.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Buscar" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Carrito" })).toBeVisible();
    // Y no aparece el corazón de favoritos (FUR-192)
    await expect(header.getByRole("button", { name: "Favoritos" })).toHaveCount(0);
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
    for (const title of ["Enlaces", "Ayuda"]) {
      await expect(footer.getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(footer.getByText("© 2026 Furniro. Todos los derechos reservados.")).toBeVisible();
    // Y no hay newsletter (FUR-192)
    await expect(footer.getByRole("heading", { name: "Newsletter" })).toHaveCount(0);
    await expect(footer.getByRole("button", { name: "Suscribirse" })).toHaveCount(0);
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

test.describe("FUR-192 Account dropdown and help pages", () => {
  test("Use the account dropdown", async ({ page }) => {
    // Dado que Ana ha iniciado sesión
    await logInToShop(page, ANA.email);
    const header = page.getByRole("banner");
    const account = header.getByRole("button", { name: "Mi cuenta" });
    await expect(account).toContainText("Ana");

    // Cuando pulsa el icono de su cuenta
    await account.click();

    // Entonces ve su saludo, su email, «Mis pedidos» y «Cerrar sesión»
    await expect(header.getByText("Hola, Ana")).toBeVisible();
    await expect(header.getByText(ANA.email)).toBeVisible();
    await expect(header.getByRole("link", { name: "Mis pedidos" })).toBeVisible();

    // Y al pulsar «Cerrar sesión» la cabecera vuelve al estado sin sesión
    await header.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(header.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Mi cuenta" })).toHaveCount(0);
  });

  test("Open a help page from the footer", async ({ page }) => {
    // Dado que el visitante está en la tienda
    await page.goto("/");

    // Cuando pulsa «Formas de pago» en el pie
    await page.getByRole("contentinfo").getByRole("link", { name: "Formas de pago" }).click();

    // Entonces ve esa página con el aviso de que es un proyecto educativo
    await expect(page).toHaveURL("/payment-methods");
    await expect(page.getByRole("heading", { name: "Formas de pago" })).toBeVisible();
    await expect(page.getByText(/proyecto educativo/)).toBeVisible();
  });
});
