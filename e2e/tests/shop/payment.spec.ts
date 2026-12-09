import { ANA, expect, logInToShop, test } from "../fixtures";

const ORDER_ID = "f0000000-0000-4000-8000-000000000002";
const CARD_NUMBER = "4111 1111 1111 1111";

test.describe("FUR-42 See the demo payment page", () => {
  test.beforeEach(async ({ page }) => {
    // Dado que Ana ha iniciado sesión y tiene un pedido pendiente (seed)
    await logInToShop(page, ANA.email);
    await expect
      .poll(() => page.evaluate(() => Boolean(localStorage.getItem("shop-token"))))
      .toBe(true);
  });

  test("Demo notice", async ({ page }) => {
    // Cuando abre la pantalla de pago de su pedido
    await page.goto(`/payment/${ORDER_ID}`);

    // Entonces ve el aviso de que es una demostración
    await expect(page.getByText("Esto es una demostración: no se cobra dinero real")).toBeVisible();
  });

  test("Card data is not stored", async ({ page }) => {
    // Dado que Ana está en la pantalla de pago
    const sentRequests: string[] = [];
    page.on("request", (request) =>
      sentRequests.push(`${request.url()} ${request.postData() ?? ""}`),
    );
    await page.goto(`/payment/${ORDER_ID}`);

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
    // Dado que Ana está en la pantalla de pago
    await page.goto(`/payment/${ORDER_ID}`);

    // Cuando pulsa «Pagar»
    await page.getByRole("button", { name: "Pagar" }).click();

    // Entonces ve «¡Gracias por tu compra!» y el número de pedido
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();
    await expect(page.getByText(`Número de pedido: ${ORDER_ID}`)).toBeVisible();
  });
});
