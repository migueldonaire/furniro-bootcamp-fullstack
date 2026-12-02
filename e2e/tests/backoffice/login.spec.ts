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

  test("Sin sesión", async ({ page }) => {
    // Cuando alguien sin sesión abre cualquier página del backoffice
    await page.goto("/orders");

    // Entonces ve la pantalla de inicio de sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});
