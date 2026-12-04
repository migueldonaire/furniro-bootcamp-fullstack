import { ANA, SEED_USERS_KEY, expect, test } from "../fixtures";

// FUR-27 Iniciar sesión en la tienda
test.describe("FUR-27 Iniciar sesión en la tienda", () => {
  test("Login correcto", async ({ page }) => {
    // Dado que existe la clienta Ana, ACTIVA (seed)
    await page.goto("/login");

    // Cuando Ana inicia sesión con su email y su contraseña
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Entrar" }).click();

    // Entonces ve «Hola, Ana» en la cabecera
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
  });

  test("Contraseña incorrecta o email que no existe", async ({ page }) => {
    // Dado que un visitante está en la página de login
    await page.goto("/login");

    // Cuando alguien inicia sesión con "ana@mail.com" y "otra"
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña").fill("otra");
    await page.getByRole("button", { name: "Entrar" }).click();

    // Entonces ve el mensaje «Credenciales no válidas»
    await expect(page.getByText("Credenciales no válidas")).toBeVisible();

    // Y ve el mismo mensaje si el email no existe
    await page.getByLabel("Email").fill("nadie@mail.com");
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("Credenciales no válidas")).toBeVisible();
  });
});
