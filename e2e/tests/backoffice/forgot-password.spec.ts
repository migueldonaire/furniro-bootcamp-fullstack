import { LUIS, expect, test } from "../fixtures";

// FUR-31 Recuperar la contraseña en el backoffice
test.describe("FUR-31 Recover password in the backoffice", () => {
  test("Ask for the email", async ({ page }) => {
    // Given: Luis is on the login page of the backoffice
    await page.goto("/login");

    // When: he clicks «¿Has olvidado tu contraseña?» and writes his email
    await page.getByRole("link", { name: "¿Has olvidado tu contraseña?" }).click();
    await page.getByLabel("Email").fill(LUIS.email);
    await page.getByRole("button", { name: "Enviar enlace" }).click();

    // Then: he sees the message
    await expect(page.getByRole("status")).toHaveText(
      "Si existe una cuenta con ese email, te hemos enviado un enlace",
    );
  });
});
