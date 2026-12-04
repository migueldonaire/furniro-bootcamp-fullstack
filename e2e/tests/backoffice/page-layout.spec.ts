import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// The list pages use the common container of the layout (like Products, FUR-122)
test.describe("Lists with the same design", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Pedidos empieza en el mismo sitio que Productos", async ({ page }) => {
=======
  test("Orders starts in the same place as Products", async ({ page }) => {
>>>>>>> origin
    // Dado el título de Productos
    await page.goto("/products");
    const productsTitle = await page.getByRole("heading", { level: 1 }).boundingBox();

    // Cuando Luis abre Pedidos
    await page.goto("/orders");
    const ordersTitle = await page.getByRole("heading", { level: 1 }).boundingBox();

    // Entonces el título está en la misma posición, sin márgenes de más
    expect(ordersTitle?.x).toBe(productsTitle?.x);
    expect(ordersTitle?.y).toBe(productsTitle?.y);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Clientes empieza en el mismo sitio que Productos", async ({ page }) => {
=======
  test("Customers starts in the same place as Products", async ({ page }) => {
>>>>>>> origin
    // Dado el título de Productos
    await page.goto("/products");
    const productsTitle = await page.getByRole("heading", { level: 1 }).boundingBox();

    // Cuando Luis abre Clientes
    await page.goto("/customers");
    const customersTitle = await page.getByRole("heading", { level: 1 }).boundingBox();

    // Entonces el título está en la misma posición, sin márgenes de más
    expect(customersTitle?.x).toBe(productsTitle?.x);
    expect(customersTitle?.y).toBe(productsTitle?.y);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("La fecha de un pedido está alineada con el resto de la fila", async ({ page }) => {
=======
  test("The date of an order is aligned with the rest of the row", async ({ page }) => {
>>>>>>> origin
    // Cuando Luis abre Pedidos
    await page.goto("/orders");
    const cells = page.getByRole("row").nth(1).getByRole("cell");

    // Entonces la celda de la fecha ocupa lo mismo que la del número de pedido
    const idCell = await cells.nth(0).boundingBox();
    const dateCell = await cells.nth(2).boundingBox();
    expect(dateCell?.y).toBe(idCell?.y);
    expect(dateCell?.height).toBe(idCell?.height);
  });
});
