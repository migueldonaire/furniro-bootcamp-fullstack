import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-53 Ver el listado de clientes
test.describe("FUR-53 Ver el listado de clientes", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("Ver los clientes", async ({ page }) => {
    // Cuando Luis abre la página de clientes
    await page.goto("/customers");

    // Entonces ve a Ana con su email, su rol y su estado
    await expect(page.getByRole("heading", { name: "Clientes", exact: true })).toBeVisible();
    const ana = page.locator("tbody tr").filter({ hasText: ANA.email });
    await expect(ana).toContainText(ANA.name);
    await expect(ana).toContainText("Cliente");
    await expect(ana).toContainText("Activo");
  });

  test("Filtrar por estado", async ({ page }) => {
    // Dado que Luis está en la página de clientes
    await page.goto("/customers");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    // Cuando elige «Inactivos»
    await page.getByLabel("Estado").selectOption({ label: "Inactivos" });

    // Entonces solo ve a Pablo, la única cuenta desactivada del seed
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Pablo Moreno");
    await expect(rows).toContainText("Inactivo");
  });

  test("Buscar por nombre o email", async ({ page }) => {
    // Dado que Luis está en la página de clientes
    await page.goto("/customers");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    // Cuando busca «pedro»
    await page.getByLabel("Buscar por nombre o email").fill("pedro");

    // Entonces solo ve a Pedro García
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Pedro García");
    await expect(rows).toContainText("pedro@mail.com");
  });
});
