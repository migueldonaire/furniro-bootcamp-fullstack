import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-53 Ver el listado de clientes
test.describe("FUR-53 Customers list", () => {
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("See the customers", async ({ page }) => {
    await page.goto("/customers");

    await expect(page.getByRole("heading", { name: "Clientes", exact: true })).toBeVisible();
    const ana = page.locator("tbody tr").filter({ hasText: ANA.email });
    await expect(ana).toContainText(ANA.name);
    await expect(ana).toContainText("Cliente");
    await expect(ana).toContainText("Activo");
  });

  test("Filter by status", async ({ page }) => {
    await page.goto("/customers");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    await page.getByLabel("Estado").selectOption({ label: "Inactivos" });

    // Pablo is the only disabled account in the seed
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Pablo Moreno");
    await expect(rows).toContainText("Inactivo");
  });

  test("Search by name or email", async ({ page }) => {
    await page.goto("/customers");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    await page.getByLabel("Buscar por nombre o email").fill("pedro");

    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Pedro García");
    await expect(rows).toContainText("pedro@mail.com");
  });
});
