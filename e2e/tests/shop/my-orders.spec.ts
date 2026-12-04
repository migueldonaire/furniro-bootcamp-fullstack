import { ANA, expect, logInToShop, test } from "../fixtures";

test.describe("FUR-43 · Mis pedidos", () => {
  test.use({ timezoneId: "Europe/Madrid" });

  test("Escenario: Solo mis pedidos", async ({ page }) => {
    await logInToShop(page, ANA.email);
    await expect
      .poll(() => page.evaluate(() => Boolean(localStorage.getItem("shop-token"))))
      .toBe(true);
    await page.goto("/my-orders");

    await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();
    const table = page.getByRole("table");

    // The full seed has seven orders for Ana and more for other customers.
    await expect(table.locator("time")).toHaveText([
      "21 nov 2026",
      "15 nov 2026",
      "13 nov 2026",
      "2 nov 2026",
      "28 oct 2026",
      "20 oct 2026",
    ]);
    const newest = table.getByRole("row").filter({ hasText: "21 nov 2026" });
    await expect(newest.getByRole("cell", { name: "Pendiente" })).toBeVisible();
    await expect(newest.getByRole("cell", { name: /406,09\s*€/ })).toBeVisible();

    const pagination = page.getByRole("navigation", { name: "Paginación" });
    await pagination.getByRole("button", { name: "Página siguiente" }).click();
    await expect(table.locator("time")).toHaveText(["12 oct 2026"]);
    await pagination.getByRole("button", { name: "Página anterior" }).click();
    await expect(table.locator("time")).toHaveCount(6);
    await expect(newest).toBeVisible();
  });

  test("shows the empty message for a customer without orders", async ({ page }) => {
    await logInToShop(page, "pedro@mail.com");
    await expect
      .poll(() => page.evaluate(() => Boolean(localStorage.getItem("shop-token"))))
      .toBe(true);
    await page.goto("/my-orders");

    await expect(page.getByText("Todavía no has hecho ningún pedido")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });

  test("redirects visitors without a session to login", async ({ page }) => {
    await page.goto("/my-orders");

    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});
