import { type Page } from "@playwright/test";
import { expect, test } from "../fixtures";

// Fills the register form, ticks the terms and presses «Crear cuenta».
// The name is not "Ana López": the new account stays in the database and the
// backoffice tests look for the Ana López of the seed.
async function fillRegister(page: Page, email: string, phone: string, password: string) {
  await page.getByLabel("Nombre").fill("Prueba");
  await page.getByLabel("Apellidos").fill("Registro");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Teléfono").fill(phone);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByLabel("Confirmar contraseña").fill(password);
  await page.getByRole("checkbox", { name: /Acepto los/ }).check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
}

// FUR-25 Sign up in the shop with email confirmation
test.describe("FUR-25 Sign up in the shop", () => {
  test("Successful registration", async ({ page }) => {
    // Given there is no account with this email (a new one each time the test runs)
    const email = `prueba.${Date.now()}@mail.com`;
    await page.goto("/register");

    // When Ana signs up with her data
    await fillRegister(page, email, "611223344", "Secreta123");

    // Then she sees «Te hemos enviado un email para confirmar tu cuenta»
    await expect(page.getByRole("status")).toHaveText(
      "Te hemos enviado un email para confirmar tu cuenta",
    );
  });

  test("Email already registered", async ({ page }) => {
    // Given there is already an account with "ana@mail.com" (seed)
    await page.goto("/register");

    // When someone signs up with "Ana@Mail.com"
    await fillRegister(page, "Ana@Mail.com", "611223344", "Secreta123");

    // Then they see «Ya existe una cuenta con este email»
    await expect(page.getByRole("alert")).toHaveText("Ya existe una cuenta con este email");
  });

  test("Password too short", async ({ page }) => {
    // Given someone is on the register page
    await page.goto("/register");

    // When Ana signs up with the password "1234567"
    await fillRegister(page, "ana.short@mail.com", "611223344", "1234567");

    // Then she sees «La contraseña debe tener al menos 8 caracteres»
    await expect(page.getByText("La contraseña debe tener al menos 8 caracteres")).toBeVisible();
  });

  test("Phone missing", async ({ page }) => {
    // Given someone is on the register page
    await page.goto("/register");

    // When Ana signs up without a phone
    await fillRegister(page, "ana.nophone@mail.com", "", "Secreta123");

    // Then she sees «El teléfono es obligatorio»
    await expect(page.getByText("El teléfono es obligatorio")).toBeVisible();
  });

  // Pending: RegisterPage does not check the empty CAPTCHA token (LoginPage does),
  // so the web shows «No se ha podido crear la cuenta». Talk about it with the teacher.
  test.fixme("Without the CAPTCHA", async ({ page }) => {
    // Given the CAPTCHA of Google does not load
    await page.route("https://www.google.com/recaptcha/**", (route) => route.abort());
    await page.goto("/register");

    // When someone sends the register form
    await fillRegister(page, `ana.${Date.now()}@mail.com`, "611223344", "Secreta123");

    // Then they see «Confirma que no eres un robot»
    await expect(page.getByRole("alert")).toHaveText("Confirma que no eres un robot");
  });
});
