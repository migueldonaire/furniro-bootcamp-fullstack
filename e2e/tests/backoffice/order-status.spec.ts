import type { APIRequestContext } from "@playwright/test";
import { ANA, LUIS, SEED_USERS_KEY, expect, logInToBackoffice, test } from "../fixtures";

const API_URL = "http://localhost:3000/api/v1";

// "Cojín Coral" in the seed: 40 units in stock and no other e2e test uses it
const CUSHION_CORAL_ID = "d0000000-0000-4000-8000-000000000025";

// Seed orders that these tests only read: the API rejects the change, so they stay the same
const SHIPPED_ORDER_URL = "/orders/f0000000-0000-4000-8000-000000000004"; // Lucía, «Enviado»
const DELIVERED_ORDER_URL = "/orders/f0000000-0000-4000-8000-000000000001"; // Ana, «Entregado»

// Ana buys 1 "Cojín Coral" through the API (POST /orders, FUR-41).
// So the test has its own pending order and does not change the orders of the seed.
async function createPendingOrder(request: APIRequestContext): Promise<string> {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: ANA.email, password: SEED_USERS_KEY },
  });
  expect(login.ok()).toBe(true);
  const { accessToken } = (await login.json()) as { accessToken: string };

  const order = await request.post(`${API_URL}/orders`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      items: [{ productId: CUSHION_CORAL_ID, quantity: 1 }],
      address: {
        fullName: ANA.name,
        phone: ANA.phone,
        street: "Plaza Mayor 2, 1º B",
        city: "Valencia",
        province: "Valencia",
        postalCode: "46001",
        country: "ES",
      },
    },
  });
  expect(order.ok()).toBe(true);
  const { id } = (await order.json()) as { id: string };
  return id;
}

// FUR-52 Cambiar el estado de un pedido
test.describe("FUR-52 Cambiar el estado de un pedido", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("Marcar como enviado", async ({ page, request }) => {
    // Dado un pedido «Pendiente» (Ana acaba de comprar 1 "Cojín Coral")
    const orderId = await createPendingOrder(request);
    await page.goto(`/orders/${orderId}`);
    const statusSelect = page.getByLabel("Cambiar estado");
    await expect(statusSelect).toHaveValue("PENDING");

    // Cuando Luis lo cambia a «Enviado» y guarda
    await statusSelect.selectOption({ label: "Enviado" });
    await page.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces el pedido pasa a «Enviado»
    const titleRow = page.getByRole("heading", { name: "Detalle del pedido" }).locator("..");
    await expect(titleRow).toContainText("Enviado");

    // Y sigue «Enviado» al recargar la página: se ha guardado en la base de datos
    await page.reload();
    await expect(statusSelect).toHaveValue("SHIPPED");
  });

  test("Un pedido enviado no se puede cancelar", async ({ page }) => {
    // Dado que el pedido de Lucía está «Enviado» (seed)
    await page.goto(SHIPPED_ORDER_URL);
    const statusSelect = page.getByLabel("Cambiar estado");
    await expect(statusSelect).toHaveValue("SHIPPED");

    // Cuando Luis intenta cambiarlo a «Cancelado»
    await statusSelect.selectOption({ label: "Cancelado" });
    await expect(page.getByText("✗ Cambio no permitido")).toBeVisible();
    await page.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje de la API y el pedido sigue «Enviado»
    await expect(page.getByRole("alert")).toHaveText("Solo se pueden cancelar pedidos pendientes");
    await page.reload();
    await expect(statusSelect).toHaveValue("SHIPPED");
  });

  test("No se puede volver atrás", async ({ page }) => {
    // Dado que el pedido de Ana está «Entregado» (seed)
    await page.goto(DELIVERED_ORDER_URL);
    const statusSelect = page.getByLabel("Cambiar estado");
    await expect(statusSelect).toHaveValue("DELIVERED");

    // Cuando Luis intenta cambiarlo a «Pendiente»
    await statusSelect.selectOption({ label: "Pendiente" });
    await expect(page.getByText("✗ Cambio no permitido")).toBeVisible();
    await page.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje de la API y el pedido sigue «Entregado»
    await expect(page.getByRole("alert")).toHaveText("No se puede pasar de Entregado a Pendiente");
    await page.reload();
    await expect(statusSelect).toHaveValue("DELIVERED");
  });
});
