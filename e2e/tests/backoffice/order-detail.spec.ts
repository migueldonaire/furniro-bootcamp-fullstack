import { ANA, LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-51 Ver el detalle de un pedido en el backoffice
test.describe("FUR-51 Order detail in the backoffice", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Ver el detalle", async ({ page }) => {
=======
  test("See the order detail", async ({ page }) => {
>>>>>>> origin
    // Dado que Ana compró 2 "Silla Nora" a 100 € sin IVA y 1 "Mesa Nube" a 120 € (seed)
    // Cuando Luis abre ese pedido
    await page.goto("/orders/f0000000-0000-4000-8000-000000000001");

    // Entonces ve el nombre, email y teléfono de Ana
    await expect(page.getByRole("heading", { name: "Detalle del pedido" })).toBeVisible();
    const customer = page.getByRole("region", { name: "Cliente" });
    await expect(customer).toContainText(ANA.name);
    await expect(customer).toContainText(ANA.email);
    await expect(customer).toContainText(ANA.phone);

    // Y las líneas con SKU
    const products = page.getByRole("region", { name: "Productos del pedido" });
    await expect(products).toContainText("Silla Nora");
    await expect(products).toContainText("FUR-SIL-001");

    // Y la dirección de entrega
    const address = page.getByRole("region", { name: "Dirección de entrega" });
    await expect(address).toContainText("Plaza Mayor 2, 1º B");

    // Y el envío y el total: (2 × 100 + 120) × 1,21 + 8 = 395,20 €
    await expect(products).toContainText(/8,00\s€/);
    await expect(products).toContainText(/395,20\s€/);
  });

<<<<<<< HEAD
  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Pedido que no existe", async ({ page }) => {
=======
  test("Order that does not exist", async ({ page }) => {
>>>>>>> origin
    // Cuando Luis abre un pedido que no existe
    await page.goto("/orders/f0000000-0000-4000-8000-999999999999");

    // Entonces ve «Pedido no encontrado»
    await expect(page.getByRole("heading", { name: "Pedido no encontrado" })).toBeVisible();
  });
});
