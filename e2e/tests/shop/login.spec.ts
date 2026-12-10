import { type Page } from "@playwright/test";
import { ANA, SEED_USERS_KEY, expect, logInToShop, test } from "../fixtures";

// Fills the login form and presses «Entrar»
async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

// Opens the account dropdown of the header, where «Hola, Ana» is (FUR-192)
async function openAccountMenu(page: Page) {
  await page.getByRole("button", { name: "Mi cuenta" }).click();
}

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
    await openAccountMenu(page);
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

  test("Uppercase email", async ({ page }) => {
    // Given Ana is on the login page
    await page.goto("/login");

    // When she logs in with "Ana@Mail.COM" and her password
    await fillLogin(page, "Ana@Mail.COM", SEED_USERS_KEY);

    // Then she sees her name in the header
    await openAccountMenu(page);
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
  });

  test("Account not activated", async ({ page }) => {
    // Given Diego's account is PENDING (seed)
    await page.goto("/login");

    // When Diego logs in with his correct password
    await fillLogin(page, "diego@mail.com", SEED_USERS_KEY);

    // Then he sees «Confirma tu email antes de entrar»
    await expect(page.getByRole("alert")).toHaveText("Confirma tu email antes de entrar");
  });

  test("Disabled account", async ({ page }) => {
    // Given an administrator has disabled Pablo's account (seed)
    await page.goto("/login");

    // When Pablo logs in
    await fillLogin(page, "pablo@mail.com", SEED_USERS_KEY);

    // Then he sees that his account is disabled
    await expect(page.getByRole("alert")).toHaveText(
      "Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com",
    );
  });

  test("Too many attempts", async ({ page }) => {
    // Given someone has failed 5 times in the last minute
    await page.goto("/login");
    for (let attempt = 1; attempt <= 5; attempt++) {
      const response = page.waitForResponse((res) => res.url().endsWith("/auth/login"));
      await fillLogin(page, ANA.email, "otra");
      await response;
    }

    // When they try a sixth time
    await fillLogin(page, ANA.email, "otra");

    // Then they see «Demasiados intentos. Espera un minuto»
    await expect(page.getByRole("alert")).toHaveText("Demasiados intentos. Espera un minuto");
  });

  test("Without the CAPTCHA", async ({ page }) => {
    // Given the CAPTCHA of Google does not load
    await page.route("https://www.google.com/recaptcha/**", (route) => route.abort());
    await page.goto("/login");

    // When someone sends the login
    await fillLogin(page, ANA.email, SEED_USERS_KEY);

    // Then they see «Confirma que no eres un robot»
    await expect(page.getByRole("alert")).toHaveText("Confirma que no eres un robot");
  });

  test("The session expires", async ({ page }) => {
    // Given Ana has session cookies that are not valid any more (FUR-179)
    await page.context().addCookies([
      { name: "access_token", value: "expired-token", url: "http://localhost:3000" },
      { name: "refresh_token", value: "expired-token", url: "http://localhost:3000" },
    ]);

    // When she tries to see her orders
    await page.goto("/my-orders");

    // Then she is asked to log in again
    await expect(page).toHaveURL("/login");
  });
});

// FUR-107 Show who has logged in, CAPTCHA and login page
test.describe("FUR-107 Who has logged in, CAPTCHA and login page", () => {
  test("See my name in the header", async ({ page }) => {
    // Given Ana has logged in
    await logInToShop(page, ANA.email);

    // When she opens any page of the shop
    await page.goto("/");

    // Then she sees «Hola, Ana» in the header instead of «Entrar»
    await openAccountMenu(page);
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
    await expect(page.getByRole("banner").getByText("Entrar")).toHaveCount(0);
  });

  test("Reload the page without losing the session", async ({ page }) => {
    // Given Ana has logged in and is on «Mis pedidos»
    await logInToShop(page, ANA.email);
    await page.goto("/my-orders");
    await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();

    // When she reloads the page
    await page.reload();

    // Then she is still on «Mis pedidos» and sees her name in the header
    await expect(page).toHaveURL("/my-orders");
    await openAccountMenu(page);
    await expect(page.getByRole("banner")).toContainText("Hola, Ana");
  });

  test("Open a private page without a session", async ({ page }) => {
    // Given nobody has logged in
    // When someone opens «Mis pedidos»
    await page.goto("/my-orders");

    // Then they go to the login page
    await expect(page).toHaveURL("/login");
  });

  test("After login goes back to where she was", async ({ page }) => {
    // Given Ana was on «Mis pedidos» and was asked to log in
    await page.goto("/my-orders");
    await expect(page).toHaveURL("/login");

    // When she logs in correctly
    await fillLogin(page, ANA.email, SEED_USERS_KEY);

    // Then she goes back to «Mis pedidos»
    await expect(page).toHaveURL("/my-orders");
  });

  test("Without the CAPTCHA the web does not call the API", async ({ page }) => {
    // Given the CAPTCHA of Google does not load
    await page.route("https://www.google.com/recaptcha/**", (route) => route.abort());
    let calledTheApi = false;
    page.on("request", (request) => {
      if (request.url().endsWith("/auth/login")) calledTheApi = true;
    });
    await page.goto("/login");

    // When someone sends the login
    await fillLogin(page, ANA.email, SEED_USERS_KEY);

    // Then they see «Confirma que no eres un robot»
    await expect(page.getByRole("alert")).toHaveText("Confirma que no eres un robot");
    // And the web does not call the API
    expect(calledTheApi).toBe(false);
  });

  test("See the login page on a computer", async ({ page }) => {
    // When someone opens /login on a wide screen
    await page.goto("/login");

    // Then they see the photo column and the form column
    await expect(page.getByRole("heading", { name: "Bienvenido de nuevo" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });

  test("See the login page on a mobile phone", async ({ page }) => {
    // Given a mobile phone screen
    await page.setViewportSize({ width: 375, height: 800 });

    // When someone opens /login
    await page.goto("/login");

    // Then they see the form
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    // And there is no horizontal scroll bar: the page is not wider than the screen
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth).toBeLessThanOrEqual(375);
  });

  test("Go to create an account", async ({ page }) => {
    // Given someone is on the login page
    await page.goto("/login");

    // When they press «Crea una» under the form
    await page.getByRole("link", { name: "Crea una" }).click();

    // Then they go to the register page
    await expect(page).toHaveURL("/register");
  });
});
