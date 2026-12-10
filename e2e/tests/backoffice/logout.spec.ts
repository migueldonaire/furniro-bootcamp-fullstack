import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

test.describe("FUR-29 Log out of the backoffice", () => {
  test("Log out at the backoffice", async ({ page }) => {
    // Dado que Luis ha iniciado sesión en el backoffice
    await logInToBackoffice(page, LUIS.email);

    // Cuando pulsa «Cerrar sesión»
    await page.getByRole("button", { name: "Cerrar sesión" }).click();

    // Entonces vuelve a la pantalla de inicio de sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});
