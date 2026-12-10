import { type Page } from "@playwright/test";
import { ANA, expect, logInToShop, test } from "../fixtures";

// «Cerrar sesión» is inside the account dropdown of the header (FUR-192)
async function logOut(page: Page) {
  await page.getByRole("button", { name: "Mi cuenta" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
}

test.describe("FUR-29 Log out of the shop", () => {
  test.beforeEach(async ({ page }) => {
    // Dado que Ana ha iniciado sesión en la tienda
    await logInToShop(page, ANA.email);
    await expect(page.getByRole("button", { name: "Mi cuenta" })).toContainText("Ana");
  });

  test("Log out of the store", async ({ page }) => {
    // Cuando pulsa «Cerrar sesión»
    await logOut(page);

    // Entonces deja de ver su nombre y ve «Iniciar sesión»
    await expect(page.getByRole("banner")).not.toContainText("Ana");
    await expect(page.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
  });

  test("After logging out, you don't see your orders", async ({ page }) => {
    // Dado que Ana ha cerrado sesión
    await logOut(page);
    // The API has deleted the session cookies (FUR-179)
    await expect
      .poll(async () => (await page.context().cookies()).map((cookie) => cookie.name))
      .not.toContain("access_token");

    // Cuando intenta abrir «Mis pedidos»
    await page.goto("/my-orders");

    // Entonces va a la página de inicio de sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});
