import { ANA, expect, logInToShop, test } from "../fixtures";

// FUR-179 The session lives in two HttpOnly cookies:
// access_token (5 minutes) and refresh_token (7 days)
test.describe("FUR-179 Session with refresh token", () => {
  test.beforeEach(async ({ page }) => {
    await logInToShop(page, ANA.email);
    await page.goto("/my-orders");
    await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();
  });

  test("When the access token expires, the web renews it and the data still shows", async ({
    page,
  }) => {
    // Given the access token has expired (the browser deletes its cookie)
    await page.context().clearCookies({ name: "access_token" });

    // When Ana reloads her orders
    await page.reload();

    // Then she still sees them: the web asked POST /auth/refresh for a new token
    await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
  });

  test("When the refresh token expires too, she goes to the login with a notice", async ({
    page,
  }) => {
    // Given both cookies have expired
    await page.context().clearCookies();

    // When Ana opens one of her orders
    await page
      .getByRole("link", { name: /Ver detalle/ })
      .first()
      .click();

    // Then she goes to the login and sees why
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("status")).toHaveText(
      "Tu sesión ha caducado. Vuelve a iniciar sesión.",
    );
  });
});
