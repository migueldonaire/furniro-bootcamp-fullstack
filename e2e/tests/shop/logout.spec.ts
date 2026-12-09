import { ANA, expect, logInToShop, test } from "../fixtures";

test.describe("FUR-29 Cerrar sesión en la tienda", () => {
  test.beforeEach(async ({ page }) => {
    await logInToShop(page, ANA.email);
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
  });

  test("Log out of the store", async ({ page }) => {
    await page.getByRole("button", { name: "Cerrar sesión" }).click();

    await expect(page.getByRole("banner")).not.toContainText("Ana");
    await expect(page.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
  });

  test("After logging out, you don't see your orders", async ({ page }) => {
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("shop-token"))).toBeNull();

    await page.goto("/my-orders");

    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});
