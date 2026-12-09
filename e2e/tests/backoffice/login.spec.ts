import { ANA, LUIS, SEED_USERS_KEY, expect, test } from "../fixtures";

// FUR-28 Iniciar sesión en el backoffice (solo administradores)
test.describe("FUR-28 Iniciar sesión en el backoffice", () => {
  test("Un administrador entra", async ({ page }) => {
    // Cuando Luis inicia sesión en el backoffice con "luis@furniro.com" y su contraseña
    await page.goto("/login");
    await page.getByLabel("Email").fill(LUIS.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Entrar" }).click();

    // Entonces ve el listado de productos
    await expect(page).toHaveURL("/products");
    await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
  });

  test("Una clienta no puede entrar", async ({ page }) => {
    // Cuando Ana inicia sesión en el backoffice con su contraseña correcta
    await page.goto("/login");
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Entrar" }).click();

    // Entonces ve el mensaje «No tienes permiso para acceder»
    await expect(page.getByRole("alert")).toHaveText("No tienes permiso para acceder");
    // Y no se guarda ningún token
    const token = await page.evaluate(() => localStorage.getItem("backoffice-token"));
    expect(token).toBeNull();
  });

  test("Credenciales incorrectas", async ({ page }) => {
    // Cuando alguien inicia sesión con "luis@furniro.com" y "otra"
    await page.goto("/login");
    await page.getByLabel("Email").fill(LUIS.email);
    await page.getByLabel("Contraseña", { exact: true }).fill("otra");
    await page.getByRole("button", { name: "Entrar" }).click();

    // Entonces ve el mensaje «Credenciales no válidas»
    await expect(page.getByRole("alert")).toHaveText("Credenciales no válidas");
  });

  test("Too many attempts", async ({ page }) => {
    // Given someone has failed 5 times in the last minute
    await page.goto("/login");
    for (let attempt = 1; attempt <= 5; attempt++) {
      await page.getByLabel("Email").fill(LUIS.email);
      await page.getByLabel("Contraseña", { exact: true }).fill("otra");
      const response = page.waitForResponse((res) => res.url().endsWith("/auth/login"));
      await page.getByRole("button", { name: "Entrar" }).click();
      await response;
    }

    // When they try a sixth time
    await page.getByRole("button", { name: "Entrar" }).click();

    // Then they see «Demasiados intentos. Espera un minuto»
    await expect(page.getByRole("alert")).toHaveText("Demasiados intentos. Espera un minuto");
  });

  test("Sin sesión", async ({ page }) => {
    // Cuando alguien sin sesión abre cualquier página del backoffice
    await page.goto("/orders");

    // Entonces ve la pantalla de inicio de sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});

// FUR-121 Bugs of the backoffice login
test.describe("FUR-121 Backoffice login: expired token and back to the page it came from", () => {
  test("After login goes back to the page it came from", async ({ page }) => {
    // Given: nobody has logged in and Luis opens the orders page
    await page.goto("/orders");
    await expect(page).toHaveURL("/login");

    // When: he logs in
    await page.getByLabel("Email").fill(LUIS.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Entrar" }).click();

    // Then: he goes back to the orders page
    await expect(page).toHaveURL("/orders");
  });

  test("Expired token is removed", async ({ page }) => {
    // Given: the browser has a token that is not valid any more
    await page.goto("/login");
    await page.evaluate(() => localStorage.setItem("backoffice-token", "expired-token"));

    // When: someone opens a page of the backoffice
    await page.goto("/products");

    // Then: they see the login and the token is gone
    await expect(page).toHaveURL("/login");
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("backoffice-token")))
      .toBeNull();
  });
});
