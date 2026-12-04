import type { APIRequestContext } from "@playwright/test";
import { LUIS, SEED_USERS_KEY, expect, logInToBackoffice, test } from "../fixtures";

const API_URL = "http://localhost:3000/api/v1";
const SHOP_URL = "http://localhost:5173";

// A customer of the seed that no other e2e test uses
const LAURA = { id: "a0000000-0000-4000-8000-000000000012", email: "laura@mail.com" };

// The test leaves Laura deactivated in the database. So, before it starts,
// Luis activates her through the API: the test can run again and again.
async function activateLaura(request: APIRequestContext) {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: LUIS.email, password: SEED_USERS_KEY },
  });
  expect(login.ok()).toBe(true);
  const { accessToken } = (await login.json()) as { accessToken: string };

  const change = await request.patch(`${API_URL}/admin/users/${LAURA.id}/status`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { status: "ACTIVE" },
  });
  expect(change.ok()).toBe(true);
}

// FUR-55 Activar o desactivar un cliente
test.describe("FUR-55 Activate or deactivate a customer", () => {
  test("Deactivate a customer", async ({ page, request }) => {
    await activateLaura(request);
    await logInToBackoffice(page, LUIS.email);

    await page.goto(`/customers/${LAURA.id}`);
    await page.getByRole("button", { name: "Desactivar cuenta" }).click();

    // The page loads again with the new status
    await expect(page.getByRole("button", { name: "Activar cuenta" })).toBeVisible();
    await expect(page.getByText("Inactivo", { exact: true })).toBeVisible();

    // Laura tries to log in to the shop
    await page.goto(`${SHOP_URL}/login`);
    await page.getByLabel("Email").fill(LAURA.email);
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByLabel("Confirmo que no soy un robot").check();
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(
      page.getByText("Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com"),
    ).toBeVisible();
  });
});
