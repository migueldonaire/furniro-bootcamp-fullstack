import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// Other tests (and manual testing) can create accounts, so these tests do not count rows.

// FUR-53 Ver el listado de clientes en el backoffice
test.describe("FUR-53 Customers list in the backoffice", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("See the customers", async ({ page }) => {
    // Dado que hay cuentas (las del seed y las que creen otros tests)
    // Cuando Luis abre el listado de usuarios
    await page.goto("/customers");

    // Entonces ve el listado con el total de cuentas en el pie
    await expect(page.getByRole("heading", { name: "Clientes" })).toBeVisible();
    await expect(page.getByText(/Mostrando 1–\d+ de \d+ clientes/)).toBeVisible();

    // Con nombre, email, teléfono, rol, estado y fecha de alta
    const anaRow = page.getByRole("row").filter({ hasText: ANA.email });
    await expect(anaRow).toContainText(ANA.name);
    await expect(anaRow).toContainText(ANA.phone);
    await expect(anaRow).toContainText("Cliente");
    await expect(anaRow).toContainText("Activo");
    await expect(anaRow).toContainText("Alta 03/10/2026");
  });

  test("Filter by status", async ({ page }) => {
    // Dado que Diego no ha confirmado su email (seed)
    await page.goto("/customers");

    // Cuando Luis filtra por "Pendientes"
    await page.getByLabel("Estado").selectOption({ label: "Pendientes" });

    // Entonces solo ve cuentas pendientes, entre ellas la de Diego
    await expect(page.getByRole("row").filter({ hasText: "diego@mail.com" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: /Activo|Inactivo/ })).toHaveCount(0);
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
