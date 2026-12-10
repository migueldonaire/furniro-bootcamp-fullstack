import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-179 The session lives in two HttpOnly cookies:
// access_token (5 minutes) and refresh_token (7 days)
test.describe("FUR-179 Session with refresh token", () => {
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("When the access token expires, the web renews it and the data still shows", async ({
    page,
  }) => {
    // Given the access token has expired (the browser deletes its cookie)
    await page.context().clearCookies({ name: "access_token" });

    // When Luis reloads the products page
    await page.reload();

    // Then he still sees the products: the web asked POST /auth/refresh for a new token
    await expect(page).toHaveURL("/products");
    await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
  });

  test("When the refresh token expires too, he goes to the login with a notice", async ({
    page,
  }) => {
    // Given both cookies have expired
    await page.context().clearCookies();

    // When Luis opens the orders
    await page.getByRole("link", { name: "Pedidos" }).click();

    // Then he goes to the login and sees why
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("status")).toHaveText(
      "Tu sesión ha caducado. Vuelve a iniciar sesión.",
    );
  });
});
