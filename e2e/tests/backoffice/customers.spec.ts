import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-53 Ver el listado de clientes en el backoffice
test.describe("FUR-53 Customers list in the backoffice", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Ver los clientes", async ({ page }) => {
=======
  test("See the customers", async ({ page }) => {
>>>>>>> origin
    // Dado que hay 13 cuentas (seed)
    // Cuando Luis abre el listado de usuarios
    await page.goto("/customers");

    // Entonces ve las 13 (más la fila de la cabecera)
    await expect(page.getByRole("heading", { name: "Clientes" })).toBeVisible();
    await expect(page.getByRole("row")).toHaveCount(14);

    // Con nombre, email, teléfono, rol, estado y fecha de alta
    const anaRow = page.getByRole("row").filter({ hasText: ANA.email });
    await expect(anaRow).toContainText(ANA.name);
    await expect(anaRow).toContainText(ANA.phone);
    await expect(anaRow).toContainText("Cliente");
    await expect(anaRow).toContainText("Activo");
    await expect(anaRow).toContainText("Alta 03/10/2026");
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Filtrar por estado", async ({ page }) => {
=======
  test("Filter by status", async ({ page }) => {
>>>>>>> origin
    // Dado que Diego es la única cuenta que no ha confirmado su email (seed)
    await page.goto("/customers");

    // Cuando Luis filtra por "Pendientes"
    await page.getByLabel("Estado").selectOption({ label: "Pendientes" });

    // Entonces solo ve las cuentas pendientes
    await expect(page.getByRole("row")).toHaveCount(2);
    await expect(page.getByRole("row").nth(1)).toContainText("diego@mail.com");
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Buscar por nombre o email", async ({ page }) => {
=======
  test("Search by name or email", async ({ page }) => {
>>>>>>> origin
    await page.goto("/customers");

    // Cuando Luis busca "ana@"
    await page.getByLabel("Buscar por nombre o email").fill("ana@");

    // Entonces solo ve a Ana
    await expect(page.getByRole("row")).toHaveCount(2);
    await expect(page.getByRole("row").nth(1)).toContainText(ANA.email);
  });
});
