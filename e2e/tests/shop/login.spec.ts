import { ANA, SEED_USERS_KEY, expect, test } from "../fixtures";

// FUR-27 Iniciar sesión en la tienda
test.describe("FUR-27 Iniciar sesión en la tienda", () => {
  // Fixme: the header does not show the name of the user yet
  test.fixme("Login correcto", async ({ page }) => {
    // Dado que existe la clienta Ana, ACTIVA (seed)
    await page.goto("/login");

    // Cuando Ana inicia sesión con su email y su contraseña
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByLabel("Confirmo que no soy un robot").check();
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    // Entonces ve su nombre en la cabecera
    await expect(page.getByRole("banner")).toContainText("Ana");
  });

  test("Contraseña incorrecta o email que no existe", async ({ page }) => {
    // Dado que un visitante está en la página de login
    await page.goto("/login");
    await page.getByLabel("Confirmo que no soy un robot").check();

    // Cuando alguien inicia sesión con "ana@mail.com" y "otra"
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña").fill("otra");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    // Entonces ve el mensaje «Credenciales no válidas»
    await expect(page.getByText("Credenciales no válidas")).toBeVisible();

    // Y ve el mismo mensaje si el email no existe
    await page.getByLabel("Email").fill("nadie@mail.com");
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByText("Credenciales no válidas")).toBeVisible();
  });

  test("Sin pasar el CAPTCHA", async ({ page }) => {
    // Dado que un visitante está en la página de login
    await page.goto("/login");

    // Cuando alguien envía el login sin marcar el CAPTCHA
    await page.getByLabel("Email").fill(ANA.email);
    await page.getByLabel("Contraseña").fill(SEED_USERS_KEY);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    // Entonces ve el mensaje «Confirma que no eres un robot»
    await expect(page.getByText("Confirma que no eres un robot")).toBeVisible();
  });
});
