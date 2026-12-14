import type { Page } from "@playwright/test";
import { ANA, LUCIA, expect, logInToShop, test } from "../fixtures";

const CARD_NUMBER = "4111 1111 1111 1111";

// Logs in, adds a Silla Leviosa to the cart, fills the delivery address and confirms:
// the customer ends up on the payment page. The order is NOT created yet (FUR-203).
async function openPaymentWithChair(
  page: Page,
  customer: { name: string; email: string; phone: string },
) {
  await logInToShop(page, customer.email);
  await page.goto("/products/d0000000-0000-4000-8000-000000000002");
  await page.getByLabel("Cantidad").fill("1");
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.getByRole("link", { name: "Carrito", exact: true }).click();
  await page.getByRole("button", { name: "Finalizar compra" }).click();
  await expect(page.getByText("Cargando dirección habitual...")).toBeHidden();
  await page.getByLabel("Nombre completo").fill(customer.name);
  await page.getByLabel("Teléfono").fill(customer.phone);
  await page.getByLabel("Calle y número").fill("Calle Colón 10");
  await page.getByLabel("Ciudad").fill("Valencia");
  await page.getByLabel("Código postal").fill("46004");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page).toHaveURL("/payment");
}

// Ana is used in the tests that do not pay (other tests count her orders);
// Lucía in the tests that pay and create an order.
test.describe("FUR-42 See the demo payment page", () => {
  test("Demo notice", async ({ page }) => {
    // Dado que Ana ha confirmado la dirección de entrega
    // Cuando llega a la pantalla de pago
    await openPaymentWithChair(page, ANA);

    // Entonces ve el aviso de que es una demostración
    await expect(page.getByText("Esto es una demostración: no se cobra dinero real")).toBeVisible();
  });

  test("Leaving without paying does not create the order (FUR-203)", async ({ page }) => {
    // Dado que Ana tiene una silla en el carrito
    const createdOrders: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().endsWith("/orders")) {
        createdOrders.push(request.url());
      }
    });

    // Cuando llega a la pantalla de pago y se va sin pulsar «Pagar»
    await openPaymentWithChair(page, ANA);
    await page.getByRole("link", { name: "Carrito", exact: true }).click();

    // Entonces no se ha creado ningún pedido (el stock no se toca)
    expect(createdOrders).toEqual([]);
    // Y la silla sigue en el carrito
    await expect(page.getByText("Silla Leviosa")).toBeVisible();
  });

  test("Empty card", async ({ page }) => {
    // Dado que Ana está en la pantalla de pago con el campo de la tarjeta vacío
    await openPaymentWithChair(page, ANA);

    // Cuando pulsa «Pagar»
    await page.getByRole("button", { name: "Pagar" }).click();

    // Entonces ve un mensaje y no pasa a «Gracias»
    await expect(page.getByRole("alert")).toHaveText("Escribe los 16 números de la tarjeta");
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeHidden();
  });

  test("Card data is not stored", async ({ page }) => {
    // Dado que Lucía está en la pantalla de pago
    const sentRequests: string[] = [];
    page.on("request", (request) =>
      sentRequests.push(`${request.url()} ${request.postData() ?? ""}`),
    );
    await openPaymentWithChair(page, LUCIA);

    // Cuando escribe un número de tarjeta y pulsa «Pagar»
    await page.getByLabel("Número de tarjeta").fill(CARD_NUMBER);
    await page.getByRole("button", { name: "Pagar" }).click();
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();

    // Entonces el número no se envía en ninguna petición
    expect(sentRequests.join(" ")).not.toContain("4111");
    // Y no se guarda en localStorage ni en sessionStorage
    const storage = await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(storage).not.toContain("4111");
  });

  test("After paying", async ({ page }) => {
    // Dado que Lucía está en la pantalla de pago
    await openPaymentWithChair(page, LUCIA);

    // Cuando escribe un número de tarjeta y pulsa «Pagar»
    await page.getByLabel("Número de tarjeta").fill(CARD_NUMBER);
    await page.getByRole("button", { name: "Pagar" }).click();

    // Entonces ve «¡Gracias por tu compra!» con el número de pedido corto
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();
    await expect(page.getByText(/^#[a-f0-9]{8}$/)).toBeVisible();
    // Y los enlaces a «Mis pedidos» y al catálogo
    await page.getByRole("link", { name: "Ver mis pedidos" }).click();
    await expect(page).toHaveURL(/\/my-orders$/);
  });
});
