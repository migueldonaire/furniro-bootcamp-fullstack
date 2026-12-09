import { expect, test } from "../fixtures";

test.describe("FUR-34 Buscar productos por nombre", () => {
  test("Buscar una parte del nombre", async ({ page }) => {
    // Dado
    await page.goto("/");
    await page.getByRole("button", { name: "Buscar" }).click();

    // Cuando
    await page.getByLabel("Buscar productos").fill("nor");

    // Entonces
    await expect(page).toHaveURL("/?search=nor");
    await expect(page.getByText("Búsqueda: nor")).toBeVisible();
    await expect(page.getByRole("article").filter({ hasText: "Silla Nora" })).toBeVisible();
    await expect(page.getByText("Mesa Asgaard")).toHaveCount(0);
  });
});
