import { test as base, expect, type Page } from "@playwright/test";

// Users of database/seed.sql. SEED_USERS_KEY is the password that all of them share:
// it is public (README) and only exists in the test data, it is not a secret.
export const SEED_USERS_KEY = "Furniro123";
export const ANA = { name: "Ana López", email: "ana@mail.com", phone: "611223344" }; // customer
export const LUCIA = { name: "Lucía Fernández", email: "lucia@mail.com", phone: "622334455" };
export const LUIS = { email: "luis@furniro.com" }; // administrator

// To log in by calling the API directly (without the web), the API asks for a captchaToken (FUR-107).
// In the e2e tests the API uses the Google test key, which accepts any token.
export const E2E_CAPTCHA_TOKEN = "e2e-test-token";

// The API lets only 5 logins per minute from the same computer (FUR-27).
// So that the tests do not block each other, each test pretends to come from
// a different computer: it sends a different IP in the header X-Forwarded-For.
// The header goes only to our API: Google rejects it and the CAPTCHA would not load (FUR-107).
// Import { test, expect } from this file, not from "@playwright/test".
export const test = base.extend({
  page: async ({ page }, use) => {
    const randomNumber = () => Math.floor(Math.random() * 255);
    const fakeIp = `10.0.${randomNumber()}.${randomNumber()}`;
    await page.route("http://localhost:3000/**", (route) =>
      route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": fakeIp } }),
    );
    await use(page);
  },
});

export { expect };

// Logs in to the shop and waits for the answer of the API
export async function logInToShop(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/auth/login"));
  await page.getByRole("button", { name: "Entrar" }).click();
  expect((await loginResponse).ok()).toBe(true);
}

// Logs in to the backoffice and waits until it shows the products
export async function logInToBackoffice(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(SEED_USERS_KEY);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/products");
}
