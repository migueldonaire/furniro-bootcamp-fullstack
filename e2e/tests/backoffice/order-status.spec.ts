import type { APIRequestContext } from "@playwright/test";
import { LUIS, SEED_USERS_KEY, expect, logInToBackoffice, test } from "../fixtures";

const API_URL = "http://localhost:3000/api/v1";

// A customer of the seed that no other e2e test counts orders for
// (Ana, Pedro and Javier are counted in customer-detail.spec.ts)
const SARA = { name: "Sara Navarro", email: "sara@mail.com", phone: "655667788" };

// "Cojín Coral" in the seed: 40 units in stock and no other e2e test uses it
const CUSHION_CORAL_ID = "d0000000-0000-4000-8000-000000000025";

// Sara buys 1 "Cojín Coral" through the API (POST /orders, FUR-41).
// So the test has its own pending order and does not change the orders of the seed.
async function createPendingOrder(request: APIRequestContext): Promise<string> {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: SARA.email, password: SEED_USERS_KEY },
  });
  expect(login.ok()).toBe(true);
  const { accessToken } = (await login.json()) as { accessToken: string };

  const order = await request.post(`${API_URL}/orders`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      items: [{ productId: CUSHION_CORAL_ID, quantity: 1 }],
      address: {
        fullName: SARA.name,
        phone: SARA.phone,
        street: "Calle Russafa 9",
        city: "Sevilla",
        province: "Sevilla",
        postalCode: "41001",
        country: "ES",
      },
    },
  });
  expect(order.ok()).toBe(true);
  const { id } = (await order.json()) as { id: string };
  return id;
}

// FUR-52 Cambiar el estado de un pedido.
// The scenarios that the API rejects change nothing in the database, and
// "Mark as shipped" uses its own new order, so the seed stays the same for the other tests.
test.describe("FUR-52 Cambiar el estado de un pedido", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Un pedido enviado no se puede cancelar", async ({ page }) => {
    // Dado que el pedido de Lucía está "Enviado" (seed)
    await page.goto("/orders/f0000000-0000-4000-8000-000000000004");
    const statusCard = page.getByRole("region", { name: "Estado del pedido" });

    // Cuando Luis intenta cancelarlo
    await statusCard.getByLabel("Cambiar estado").selectOption({ label: "Cancelado" });
    await statusCard.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje «Solo se pueden cancelar pedidos pendientes»
    await expect(statusCard.getByRole("alert")).toHaveText(
      "Solo se pueden cancelar pedidos pendientes",
    );
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("No se puede volver atrás", async ({ page }) => {
    // Dado que el pedido de Ana está "Entregado" (seed)
    await page.goto("/orders/f0000000-0000-4000-8000-000000000001");
    const statusCard = page.getByRole("region", { name: "Estado del pedido" });

    // Cuando Luis intenta cambiarlo a "Pendiente"
    await statusCard.getByLabel("Cambiar estado").selectOption({ label: "Pendiente" });
    await statusCard.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje «No se puede pasar de Entregado a Pendiente»
    await expect(statusCard.getByRole("alert")).toHaveText(
      "No se puede pasar de Entregado a Pendiente",
    );
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Mark as shipped", async ({ page, request }) => {
    const orderId = await createPendingOrder(request);
    await page.goto(`/orders/${orderId}`);
    const statusSelect = page.getByLabel("Cambiar estado");
    await expect(statusSelect).toHaveValue("PENDING");

    await statusSelect.selectOption({ label: "Enviado" });
    await page.getByRole("button", { name: "Guardar estado" }).click();

    const titleRow = page.getByRole("heading", { name: "Detalle del pedido" }).locator("..");
    await expect(titleRow).toContainText("Enviado");

    // After reloading it is still «Enviado»: it was saved in the database
    await page.reload();
    await expect(statusSelect).toHaveValue("SHIPPED");
  });
});
