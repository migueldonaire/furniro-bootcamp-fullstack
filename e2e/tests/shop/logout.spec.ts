import { ANA, expect, logInToShop, test } from "../fixtures";

test.describe("FUR-29 Log out of the shop", () => {
  test.beforeEach(async ({ page }) => {
    // Dado que Ana ha iniciado sesión en la tienda
    await logInToShop(page, ANA.email);
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
  });

  test("Log out of the store", async ({ page }) => {
    // Cuando pulsa «Cerrar sesión»
    await page.getByRole("button", { name: "Cerrar sesión" }).click();

    // Entonces deja de ver su nombre y ve «Iniciar sesión»
    await expect(page.getByRole("banner")).not.toContainText("Ana");
    await expect(page.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
  });

  test("After logging out, you don't see your orders", async ({ page }) => {
    // Dado que Ana ha cerrado sesión
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("shop-token"))).toBeNull();

    // Cuando intenta abrir «Mis pedidos»
    await page.goto("/my-orders");

    // Entonces va a la página de inicio de sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});
