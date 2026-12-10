import { expect, test } from "../fixtures";

// FUR-191 Páginas «Sobre nosotros» y «Contacto»
test.describe("FUR-191 Sobre nosotros y Contacto", () => {
  test("Ir a «Sobre nosotros» desde la cabecera", async ({ page }) => {
    // Dado un visitante en la tienda
    await page.goto("/");

    // Cuando pulsa «Sobre nosotros» en la cabecera
    await page.getByRole("banner").getByRole("link", { name: "Sobre nosotros" }).click();

    // Entonces ve la página con el texto del bootcamp
    await expect(page.getByRole("heading", { name: "Sobre nosotros" })).toBeVisible();
    await expect(page.getByText(/proyecto final del bootcamp/)).toBeVisible();
  });

  test("Ir a «Contacto» desde la cabecera", async ({ page }) => {
    // Dado un visitante en la tienda
    await page.goto("/");

    // Cuando pulsa «Contacto» en la cabecera
    await page.getByRole("banner").getByRole("link", { name: "Contacto" }).click();

    // Entonces ve la dirección de ADEIT y el mapa
    await expect(page.getByRole("heading", { name: "Contacto" })).toBeVisible();
    await expect(page.getByRole("main").getByText("Plaza Virgen de la Paz, 3")).toBeVisible();
    await expect(page.getByTitle("Mapa de ADEIT en València")).toBeVisible();
  });
});
