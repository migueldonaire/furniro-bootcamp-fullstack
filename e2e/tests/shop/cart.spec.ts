import { type Page } from "@playwright/test";
import { expect, test } from "../fixtures";

// Silla Nora in the seed: 100 € without VAT, VAT 21 %, 5 units in stock
const CHAIR_NORA_URL = "/products/d0000000-0000-4000-8000-000000000001";

// The cart lives only in the browser: to fill it, open the product page and add it
async function addChairNoraToCart(page: Page, quantity: number) {
  await page.goto(CHAIR_NORA_URL);
  await page.getByLabel("Cantidad").fill(String(quantity));
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
}

// Fixme: the product page does not have the button «Añadir al carrito» yet (FUR-35)
test.describe("FUR-36 Añadir un producto al carrito", () => {
  test.fixme("Añadir con stock suficiente", async ({ page }) => {
    // Dado que el carrito está vacío
    // Cuando el visitante añade 2 "Silla Nora"
    await addChairNoraToCart(page, 2);

    // Entonces el icono del carrito muestra 2
    await expect(page.getByRole("link", { name: "Carrito (2)" })).toBeVisible();
  });

  test.fixme("Más unidades que el stock", async ({ page }) => {
    // Cuando el visitante añade 6 "Silla Nora"
    await addChairNoraToCart(page, 6);

    // Entonces ve el mensaje «Solo quedan 5 unidades»
    await expect(page.getByRole("alert")).toHaveText("Solo quedan 5 unidades");
    // Y el carrito no cambia
    await expect(page.getByRole("link", { name: "Carrito", exact: true })).toBeVisible();
  });
});

// Fixme: to fill the cart, the product page needs the button (FUR-35)
test.describe("FUR-37 Cambiar la cantidad de un producto del carrito", () => {
  test.fixme("Cambiar la cantidad", async ({ page }) => {
    // Dado que el carrito tiene 2 "Silla Nora"
    await addChairNoraToCart(page, 2);
    await page.getByRole("link", { name: "Carrito (2)" }).click();

    // Cuando el visitante cambia la cantidad de "Silla Nora" a 4
    await page.getByLabel("Cantidad").fill("4");

    // Entonces el carrito tiene 4 "Silla Nora"
    await expect(page.getByRole("link", { name: "Carrito (4)" })).toBeVisible();
  });
});

// Fixme: to fill the cart, the product page needs the button (FUR-35)
test.describe("FUR-38 Quitar un producto del carrito", () => {
  test.fixme("Quitar el último producto", async ({ page }) => {
    // Dado que el carrito tiene 1 "Silla Nora"
    await addChairNoraToCart(page, 1);
    await page.getByRole("link", { name: "Carrito (1)" }).click();

    // Cuando el visitante la quita
    await page.getByRole("button", { name: "Quitar Silla Nora" }).click();

    // Entonces ve el mensaje «Tu carrito está vacío»
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();
  });
});

test.describe("FUR-39 Ver el resumen del carrito con IVA y envío", () => {
  // Fixme: to fill the cart, the product page needs the button (FUR-35)
  test.fixme("Resumen con un producto", async ({ page }) => {
    // Dado que el carrito tiene 2 "Silla Nora" a 100 € sin IVA con IVA 21 %
    await addChairNoraToCart(page, 2);

    // Cuando el visitante abre el carrito
    await page.getByRole("link", { name: "Carrito (2)" }).click();

    // Entonces ve subtotal 200,00 €, IVA 42,00 €, envío 8,00 € y total 250,00 €
    await expect(page.getByText(/200,00\s€/)).toBeVisible();
    await expect(page.getByText(/42,00\s€/)).toBeVisible();
    await expect(page.getByText(/8,00\s€/)).toBeVisible();
    await expect(page.getByText(/250,00\s€/)).toBeVisible();
  });

  test("Carrito vacío", async ({ page }) => {
    // Dado que el carrito está vacío
    // Cuando el visitante abre el carrito
    await page.goto("/cart");

    // Entonces ve el mensaje «Tu carrito está vacío»
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();
    // Y no puede ir a confirmar la compra
    await expect(page.getByRole("button", { name: "Finalizar compra" })).toBeDisabled();
  });
});
test.describe("FUR-190 Same price in the product page and the cart", () => {
  test("The cart line shows the price with VAT", async ({ page }) => {
    // Dado que la ficha enseña la "Silla Nora" a 121,00 € (con IVA)
    await page.goto(CHAIR_NORA_URL);
    await expect(page.getByText(/121,00\s€/)).toBeVisible();

    // Cuando la añade y abre el carrito
    await addChairNoraToCart(page, 1);
    await page.getByRole("banner").getByRole("link", { name: "Carrito" }).click();

    // Entonces la línea enseña también 121,00 € (precio y subtotal de la línea)
    await expect(page.getByText(/^121,00\s€$/)).toHaveCount(2);
  });
});

test.describe("FUR-190 Keep the cart when reloading", () => {
  test("The cart stays the same after reloading the page", async ({ page }) => {
    await addChairNoraToCart(page, 2);
    await expect(page.getByRole("banner").getByRole("link", { name: "Carrito" })).toContainText(
      "2",
    );

    await page.reload();

    await expect(page.getByRole("banner").getByRole("link", { name: "Carrito" })).toContainText(
      "2",
    );
  });
});
