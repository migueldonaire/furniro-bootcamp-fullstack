import { ANA, expect, test } from "../fixtures";

// FUR-30 Recuperar la contraseña en la tienda
test.describe("FUR-30 Recover password in the shop", () => {
  test("Ask for the email", async ({ page }) => {
    // Given: Ana is on the login page
    await page.goto("/login");

    // When: she clicks «¿Has olvidado tu contraseña?» and writes her email
    await page.getByRole("link", { name: "¿Has olvidado tu contraseña?" }).click();
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByRole("button", { name: "Enviar enlace" }).click();

    // Then: she sees the message
    await expect(page.getByRole("status")).toHaveText(
      "Si existe una cuenta con ese email, te hemos enviado un enlace",
    );
  });
});
