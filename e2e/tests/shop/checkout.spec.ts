import type { Page } from "@playwright/test";
import { ANA, LUCIA, expect, logInToShop, test } from "../fixtures";

async function openCheckoutWithChair(page: Page) {
  await page.goto("/products/d0000000-0000-4000-8000-000000000002");
  await page.getByLabel("Cantidad").fill("1");
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.getByRole("link", { name: "Carrito", exact: true }).click();
  await page.getByRole("button", { name: "Finalizar compra" }).click();
}

// FUR-40 Indicar la dirección de entrega
test.describe("FUR-40 Indicar la dirección de entrega", () => {
  test.describe("con sesión iniciada", () => {
    // Dado que Ana ha iniciado sesión
    test.beforeEach(async ({ page }) => {
      await logInToShop(page, ANA.email);
      await openCheckoutWithChair(page);
      await expect(page.getByLabel("Ciudad")).toHaveValue("Valencia");
    });

    test("Un solo botón de confirmación y una sola transferencia", async ({ page }) => {
      await expect(page.getByRole("button", { name: "Continuar" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Confirmar pedido" })).toBeEnabled();
      await expect(page.getByRole("radio", { name: "Transferencia bancaria" })).toHaveCount(1);
      await expect(page.getByRole("radio", { name: "Transferencia bancaria" })).toBeChecked();
      await expect(page.getByRole("radio", { name: "Pago contra reembolso" })).toBeDisabled();
    });

    test("Se rellena con su dirección habitual", async ({ page }) => {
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

    test("Falta un campo obligatorio", async ({ page }) => {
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

    test("Código postal incorrecto", async ({ page }) => {
      // Cuando Ana escribe el código postal "460"
      await page.getByLabel("Código postal").fill("460");
      await page.getByRole("button", { name: "Confirmar pedido" }).click();

      // Entonces ve el mensaje «El código postal debe tener 5 cifras»
      await expect(page.getByText("El código postal debe tener 5 cifras")).toBeVisible();
    });
  });

  test("Sin sesión", async ({ page }) => {
    // Dado que un visitante no ha iniciado sesión
    // (the part "tiene productos en el carrito" needs the product page, FUR-35)
    // Cuando intenta ir a la dirección de entrega
    await page.goto("/checkout");

    // Entonces se le pide que inicie sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});

test.describe("FUR-41 Confirmar el pedido", () => {
  test("Compra correcta", async ({ page }) => {
    // Dado: Lucía añade una Silla Leviosa y abre el checkout desde el carrito.
    await logInToShop(page, LUCIA.email);
    await openCheckoutWithChair(page);

    // Cuando: rellena la dirección, confirma el pedido y paga.
    await expect(page.getByText("Cargando dirección habitual...")).toBeHidden();
    await page.getByLabel("Nombre completo").fill(LUCIA.name);
    await page.getByLabel("Teléfono").fill(LUCIA.phone);
    await page.getByLabel("Calle y número").fill("Calle Colón 10");
    await page.getByLabel("Ciudad").fill("Valencia");
    await page.getByLabel("Código postal").fill("46004");
    await page.getByRole("button", { name: "Confirmar pedido" }).click();
    await expect(page).toHaveURL("/payment");
    // The order is created when she pays, not before (FUR-203).
    const orderResponse = page.waitForResponse(
      (response) => response.request().method() === "POST" && response.url().endsWith("/orders"),
    );
    await page.getByLabel("Número de tarjeta").fill("4111 1111 1111 1111");
    await page.getByRole("button", { name: "Pagar" }).click();
    const order = (await (await orderResponse).json()) as { id: string };

    // Entonces: ve «Gracias» y el carrito queda vacío.
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();
    await page.getByRole("link", { name: "Carrito", exact: true }).click();
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();

    // El total del pedido guardado incluye el IVA y los 8 € de envío.
    await page.goto(`/my-orders/${order.id}`);
    await expect(page.getByText(/86,65\s*€/)).toBeVisible();
  });
});
