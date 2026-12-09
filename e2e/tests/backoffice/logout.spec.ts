import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

test.describe("FUR-29 Cerrar sesión en el backoffice", () => {
  test("Log out at the backoffice", async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);

    await page.getByRole("button", { name: "Cerrar sesión" }).click();

    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});
