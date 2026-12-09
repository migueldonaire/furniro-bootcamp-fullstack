import type { Page } from "@playwright/test";
import { ANA, expect, logInToShop, test } from "../fixtures";

async function openCheckoutWithChair(page: Page) {
  await expect(page).not.toHaveURL(/\/login(?:[?#].*)?$/);
  await page.goto("/products/d0000000-0000-4000-8000-000000000001");
  await page.getByLabel("Cantidad").fill("1");
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.getByRole("link", { name: "Carrito", exact: true }).click();
  await page.getByRole("button", { name: "Finalizar compra" }).click();
  await expect(page).toHaveURL("/checkout");
}

test.describe("Delivery address", () => {
  test.describe("signed in", () => {
    test.beforeEach(async ({ page }) => {
      await logInToShop(page, ANA.email);
      await openCheckoutWithChair(page);
      await expect(page.getByLabel("Ciudad")).toHaveValue("Valencia");
    });

    test("shows one confirmation button and one bank transfer option", async ({ page }) => {
      await expect(page.getByRole("button", { name: "Continuar" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Confirmar pedido" })).toBeEnabled();
      await expect(page.getByRole("radio", { name: "Transferencia bancaria" })).toHaveCount(1);
      await expect(page.getByRole("radio", { name: "Transferencia bancaria" })).toBeChecked();
      await expect(page.getByRole("radio", { name: "Pago contra reembolso" })).toBeDisabled();
    });

    test("prefills the usual address and allows editing", async ({ page }) => {
      // Dado que Ana tiene una dirección habitual en su perfil (seed)
      // Cuando abre la página de dirección de entrega (beforeEach)
      // Entonces el formulario ya viene relleno con ella
      await expect(page.getByLabel("Calle y número")).toHaveValue("Calle Colón 12, 3º");
      await expect(page.getByLabel("Ciudad")).toHaveValue("Valencia");
      await expect(page.getByLabel("Código postal")).toHaveValue("46001");

      // Y la puede cambiar
      await page.getByLabel("Calle y número").fill("C/ Colón 10");
      await expect(page.getByLabel("Calle y número")).toHaveValue("C/ Colón 10");
    });

    test("shows a required field error without submitting", async ({ page }) => {
      // Cuando Ana deja vacía la ciudad (el resto viene de su dirección habitual)
      await page.getByLabel("Nombre completo").fill("Ana López");
      await page.getByLabel("Teléfono").fill("611223344");
      await page.getByLabel("Ciudad").fill("");
      await page.getByRole("button", { name: "Confirmar pedido" }).click();

      // Entonces ve el mensaje «La ciudad es obligatoria»
      await expect(page.getByText("La ciudad es obligatoria")).toBeVisible();
      // Y no puede continuar
      await expect(page).toHaveURL("/checkout");
    });

    test("rejects an invalid postal code", async ({ page }) => {
      // Cuando Ana escribe el código postal "460"
      await page.getByLabel("Código postal").fill("460");
      await page.getByRole("button", { name: "Confirmar pedido" }).click();

      // Entonces ve el mensaje «El código postal debe tener 5 cifras»
      await expect(page.getByText("El código postal debe tener 5 cifras")).toBeVisible();
    });
  });

  test("redirects visitors to login", async ({ page }) => {
    // Dado que un visitante no ha iniciado sesión
    // (the part "tiene productos en el carrito" needs the product page, FUR-35)
    // Cuando intenta ir a la dirección de entrega
    await page.goto("/checkout");

    // Entonces se le pide que inicie sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});

test("creates the order and opens payment with one click", async ({ page }) => {
  await logInToShop(page, ANA.email);
  await openCheckoutWithChair(page);
  await expect(page.getByLabel("Ciudad")).toHaveValue("Valencia");

  const orderResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/orders") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  const response = await orderResponse;
  expect(response.status()).toBe(201);
  await expect(page).toHaveURL(/\/payment\/[a-f0-9-]+$/);
});
