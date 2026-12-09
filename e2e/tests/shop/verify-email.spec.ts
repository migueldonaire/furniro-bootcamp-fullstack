import { expect, test } from "../fixtures";

test.describe("Activar la cuenta por verificación del email", () => {
  test("Enlace inventado", async ({ page }) => {
    await page.goto("/verify-email?token=1234");

    await expect(page.getByText("El enlace no es válido")).toBeVisible();
  });
});
