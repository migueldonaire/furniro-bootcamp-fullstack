import { expect, test } from "../fixtures";

const CHAIR_NORA_URL = "/products/d0000000-0000-4000-8000-000000000001";

test.describe("FUR-35 Ver la ficha de un producto", () => {
  test("Ver la ficha", async ({ page }) => {
    // Dado
    const chairNora = page.getByRole("heading", { level: 1, name: "Silla Nora" });

    // Cuando
    await page.goto(CHAIR_NORA_URL);

    // Entonces
    await expect(chairNora).toBeVisible();
    await expect(
      page.getByText("Silla de diseño con asiento envolvente blanco y patas de madera."),
    ).toBeVisible();
    await expect(page.getByText("Sillas", { exact: true })).toBeVisible();
    await expect(page.getByText("FUR-SIL-001")).toBeVisible();
    await expect(page.getByRole("img", { name: "Silla Nora" })).toBeVisible();
    await expect(page.getByText(/121,00\s€/)).toBeVisible();
    await expect(page.getByText("5 unidades disponibles")).toBeVisible();
  });
});
