import { ANA, LUCIA, expect, logInToShop, test } from "../fixtures";

// FUR-40 Indicar la dirección de entrega
test.describe("FUR-40 Indicar la dirección de entrega", () => {
  test.describe("con sesión iniciada", () => {
    // Dado que Ana ha iniciado sesión
    // (the part "tiene productos en el carrito" needs the product page, FUR-35)
    test.beforeEach(async ({ page }) => {
      await logInToShop(page, ANA.email);
      await page.goto("/checkout");
    });

    test("Dirección correcta", async ({ page }) => {
      // Cuando rellena "Ana López", "611223344", "C/ Colón 10", "Valencia", "46004", "España"
      await page.getByLabel("Nombre completo").fill("Ana López");
      await page.getByLabel("Teléfono").fill("611223344");
      await page.getByLabel("Calle y número").fill("C/ Colón 10");
      await page.getByLabel("Ciudad").fill("Valencia");
      await page.getByLabel("Código postal").fill("46004");
      await page.getByLabel("País").selectOption("ES");
      await page.getByRole("button", { name: "Continuar" }).click();

      // Entonces puede continuar al pago
      await expect(page.getByText("Dirección guardada")).toBeVisible();
    });

    test("Se rellena con su dirección habitual", async ({ page }) => {
      // Dado que Ana tiene una dirección habitual en su perfil (seed)
      // Cuando abre la página de dirección de entrega (beforeEach)
      // Entonces el formulario ya viene relleno con ella
      await expect(page.getByLabel("Calle y número")).toHaveValue("Calle Colón 12, 3º");
      await expect(page.getByLabel("Ciudad")).toHaveValue("Valencia");
      await expect(page.getByLabel("Código postal")).toHaveValue("46001");

      // Y la puede cambiar
      await page.getByLabel("Calle y número").fill("C/ Colón 10");
      await expect(page.getByLabel("Calle y número")).toHaveValue("C/ Colón 10");
    });

    test("Falta un campo obligatorio", async ({ page }) => {
      // Cuando Ana deja vacía la ciudad (el resto viene de su dirección habitual)
      await page.getByLabel("Nombre completo").fill("Ana López");
      await page.getByLabel("Teléfono").fill("611223344");
      await page.getByLabel("Ciudad").fill("");
      await page.getByRole("button", { name: "Continuar" }).click();

      // Entonces ve el mensaje «La ciudad es obligatoria»
      await expect(page.getByText("La ciudad es obligatoria")).toBeVisible();
      // Y no puede continuar
      await expect(page.getByText("Dirección guardada")).toHaveCount(0);
    });

    test("Código postal incorrecto", async ({ page }) => {
      // Cuando Ana escribe el código postal "460"
      await page.getByLabel("Código postal").fill("460");
      await page.getByRole("button", { name: "Continuar" }).click();

      // Entonces ve el mensaje «El código postal debe tener 5 cifras»
      await expect(page.getByText("El código postal debe tener 5 cifras")).toBeVisible();
    });
  });

  test("Sin sesión", async ({ page }) => {
    // Dado que un visitante no ha iniciado sesión
    // (the part "tiene productos en el carrito" needs the product page, FUR-35)
    // Cuando intenta ir a la dirección de entrega
    await page.goto("/checkout");

    // Entonces se le pide que inicie sesión
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Inicia sesión en tu cuenta" })).toBeVisible();
  });
});

test.describe("FUR-41 Confirmar el pedido", () => {
  test("Compra correcta", async ({ page }) => {
    // Dado: Lucía añade una Silla Leviosa y abre el checkout desde el carrito.
    await logInToShop(page, LUCIA.email);
    await page.goto("/products/d0000000-0000-4000-8000-000000000002");
    await page.getByLabel("Cantidad").fill("1");
    await page.getByRole("button", { name: "Añadir al carrito" }).click();
    await page.getByRole("link", { name: "Carrito", exact: true }).click();
    await page.getByRole("button", { name: "Finalizar compra" }).click();

    // Cuando: guarda la dirección y confirma el pedido.
    await page.getByLabel("Nombre completo").fill(LUCIA.name);
    await page.getByLabel("Teléfono").fill(LUCIA.phone);
    await page.getByLabel("Calle y número").fill("Calle Colón 10");
    await page.getByLabel("Ciudad").fill("Valencia");
    await page.getByLabel("Código postal").fill("46004");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Confirmar pedido" }).click();

    // Entonces: se abre el pago y el carrito queda vacío.
    await expect(page).toHaveURL(/\/payment\/[a-f0-9-]+$/);
    const orderId = new URL(page.url()).pathname.split("/").at(-1);
    await page.getByRole("link", { name: "Carrito", exact: true }).click();
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();

    // El total del pedido guardado incluye el IVA y los 8 € de envío.
    await page.goto(`/my-orders/${orderId}`);
    await expect(page.getByText(/86,65\s*€/)).toBeVisible();
  });
});
