import { expect, test } from "../fixtures";

test.describe("FUR-26 Activate the account", () => {
  test("Made-up link", async ({ page }) => {
    // Cuando alguien abre /verify-email?token=1234
    await page.goto("/verify-email?token=1234");

    // Entonces ve el mensaje «El enlace no es válido»
    await expect(page.getByText("El enlace no es válido")).toBeVisible();
  });
});
