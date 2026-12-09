import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// The register test of the shop (FUR-25) creates a new PENDING account
// (prueba.<number>@mail.com) that stays in the database. We do not count it.
const REGISTER_TEST_EMAIL = /prueba\.\d+@mail\.com/;

// FUR-53 Ver el listado de clientes en el backoffice
test.describe("FUR-53 Customers list in the backoffice", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("See the customers", async ({ page }) => {
    // Dado que hay 13 cuentas (seed)
    // Cuando Luis abre el listado de usuarios
    await page.goto("/customers");

    // Entonces ve las 13 (más la fila de la cabecera)
    await expect(page.getByRole("heading", { name: "Clientes" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasNotText: REGISTER_TEST_EMAIL })).toHaveCount(14);

    // Con nombre, email, teléfono, rol, estado y fecha de alta
    const anaRow = page.getByRole("row").filter({ hasText: ANA.email });
    await expect(anaRow).toContainText(ANA.name);
    await expect(anaRow).toContainText(ANA.phone);
    await expect(anaRow).toContainText("Cliente");
    await expect(anaRow).toContainText("Activo");
    await expect(anaRow).toContainText("Alta 03/10/2026");
  });

  test("Filter by status", async ({ page }) => {
    // Dado que Diego es la única cuenta que no ha confirmado su email (seed)
    await page.goto("/customers");

    // Cuando Luis filtra por "Pendientes"
    await page.getByLabel("Estado").selectOption({ label: "Pendientes" });

    // Entonces solo ve las cuentas pendientes
    const rows = page.getByRole("row").filter({ hasNotText: REGISTER_TEST_EMAIL });
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1)).toContainText("diego@mail.com");
  });

  test("Search by name or email", async ({ page }) => {
    await page.goto("/customers");

    // Cuando Luis busca "ana@"
    await page.getByLabel("Buscar por nombre o email").fill("ana@");

    // Entonces solo ve a Ana
    await expect(page.getByRole("row")).toHaveCount(2);
    await expect(page.getByRole("row").nth(1)).toContainText(ANA.email);
  });
});
