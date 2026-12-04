import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

const ANA_ID = "a0000000-0000-4000-8000-000000000002";
const PEDRO_ID = "a0000000-0000-4000-8000-000000000003";
const JAVIER_ID = "a0000000-0000-4000-8000-000000000005";

// FUR-54 Ver la ficha de un cliente con sus pedidos
test.describe("FUR-54 Customer detail with their orders", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Ver la ficha", async ({ page }) => {
=======
  test("See the customer detail", async ({ page }) => {
>>>>>>> origin
    // Dado que Ana tiene 7 pedidos y ninguno cancelado (seed)
    // Cuando Luis abre la ficha de Ana desde el listado de clientes
    await page.goto("/customers");
    await page.getByRole("link", { name: ANA.name }).click();
    await expect(page).toHaveURL(`/customers/${ANA_ID}`);

    // Entonces ve su nombre, email, teléfono, estado y dirección habitual
    await expect(page.getByRole("heading", { level: 1, name: ANA.name })).toBeVisible();
    const personal = page.getByRole("region", { name: "Datos personales" });
    await expect(personal).toContainText(ANA.email);
    await expect(personal).toContainText(ANA.phone);
    await expect(page.getByText("Activo", { exact: true })).toBeVisible();
    const address = page.getByRole("region", { name: "Dirección habitual" });
    await expect(address).toContainText("Calle Colón 12, 3º");

    // Y en la cabecera, la fecha de alta, los pedidos y el total gastado
    await expect(page.getByText("Cliente desde 03/10/2026")).toBeVisible();
    await expect(page.getByText("7 pedidos")).toBeVisible();
    // In Spanish, 4-digit numbers have no thousands dot: "3028,97 €"
    await expect(page.getByText(/3028,97\s€/)).toBeVisible();

    // Y en el historial, cada pedido con su fecha y su hora
    const history = page.getByRole("region", { name: "Historial de pedidos" });
    const newestDate = history.getByRole("row").nth(1).getByRole("cell").nth(1);
    await expect(newestDate).toContainText("21/11/2026");
    await expect(newestDate).toContainText(/\d{2}:\d{2}/);

    // Y sus 7 pedidos; "Ver pedido" lleva al detalle del más reciente
    await expect(history.getByRole("link", { name: "Ver pedido" })).toHaveCount(7);
    await history.getByRole("link", { name: "Ver pedido" }).first().click();
    await expect(page).toHaveURL("/orders/f0000000-0000-4000-8000-000000000067");
    await expect(page.getByRole("heading", { name: "Detalle del pedido" })).toBeVisible();
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Un pedido cancelado no cuenta como gastado", async ({ page }) => {
=======
  test("A cancelled order does not count as spent", async ({ page }) => {
>>>>>>> origin
    // Dado que Javier tiene 7 pedidos y 3 están cancelados (seed)
    // Cuando Luis abre su ficha
    await page.goto(`/customers/${JAVIER_ID}`);

    // Entonces ve los 7 pedidos, pero el total gastado solo suma los no cancelados
    await expect(page.getByText("7 pedidos")).toBeVisible();
    await expect(page.getByText(/1695,75\s€/)).toBeVisible();
    const history = page.getByRole("region", { name: "Historial de pedidos" });
    await expect(history.getByText("Cancelado")).toHaveCount(3);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Cliente sin pedidos", async ({ page }) => {
=======
  test("Customer without orders", async ({ page }) => {
>>>>>>> origin
    // Cuando Luis abre la ficha de Pedro, que no tiene pedidos ni dirección (seed)
    await page.goto(`/customers/${PEDRO_ID}`);

    // Entonces ve el mensaje «Este cliente todavía no tiene pedidos»
    await expect(page.getByText("Este cliente todavía no tiene pedidos")).toBeVisible();
    await expect(page.getByText("Sin dirección habitual")).toBeVisible();
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Usuario que no existe", async ({ page }) => {
=======
  test("User that does not exist", async ({ page }) => {
>>>>>>> origin
    // Cuando Luis abre la ficha de un usuario que no existe
    await page.goto("/customers/a0000000-0000-4000-8000-999999999999");

    // Entonces ve «Usuario no encontrado»
    await expect(page.getByRole("heading", { name: "Usuario no encontrado" })).toBeVisible();
  });
});
