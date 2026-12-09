import { ANA, expect, logInToShop, test } from "../fixtures";

const ORDER_ID = "f0000000-0000-4000-8000-000000000002";
const CARD_NUMBER = "4111 1111 1111 1111";

test.describe("FUR-42 Ver la pantalla de pago de demostración", () => {
  test.beforeEach(async ({ page }) => {
    await logInToShop(page, ANA.email);
    await expect
      .poll(() => page.evaluate(() => Boolean(localStorage.getItem("shop-token"))))
      .toBe(true);
  });

  test("Aviso de demostración", async ({ page }) => {
    await page.goto(`/payment/${ORDER_ID}`);

    await expect(
      page.getByText("Esto es una demostración: no se cobra dinero real"),
    ).toBeVisible();
  });

  test("No se guardan datos de tarjeta", async ({ page }) => {
    const sentData: string[] = [];
    page.on("request", (request) => sentData.push(`${request.url()} ${request.postData() ?? ""}`));
    await page.goto(`/payment/${ORDER_ID}`);

    await page.getByLabel("Número de tarjeta").fill(CARD_NUMBER);
    await page.getByRole("button", { name: "Pagar" }).click();
    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();

    expect(sentData.join(" ")).not.toContain("4111");
    const storage = await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(storage).not.toContain("4111");
  });

  test("Después de pagar", async ({ page }) => {
    await page.goto(`/payment/${ORDER_ID}`);

    await page.getByRole("button", { name: "Pagar" }).click();

    await expect(page.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeVisible();
    await expect(page.getByText(`Número de pedido: ${ORDER_ID}`)).toBeVisible();
  });
});