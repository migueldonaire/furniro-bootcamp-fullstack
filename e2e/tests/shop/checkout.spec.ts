import { ANA, expect, logInToShop, test } from "../fixtures";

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
      await page.getByLabel("Nombre").fill("Ana");
      await page.getByLabel("Apellidos").fill("López");
      await page.getByLabel("Teléfono").fill("611223344");
      await page.getByLabel("Calle y número").fill("C/ Colón 10");
      await page.getByLabel("Ciudad").fill("Valencia");
      await page.getByLabel("Código postal").fill("46004");
      await page.getByLabel("País").selectOption("ES");
      await page.getByRole("button", { name: "Continuar" }).click();

      // Entonces puede continuar al pago
      await expect(page.getByRole("status")).toContainText("Dirección guardada");
    });

    // Fixme: the form does not load the usual address of the user yet
    test.fixme("Se rellena con su dirección habitual", async ({ page }) => {
      // Dado que Ana tiene una dirección habitual en su perfil (seed)
      // Cuando abre la página de dirección de entrega (beforeEach)
      // Entonces el formulario ya viene relleno con ella
      await expect(page.getByLabel("Calle y número")).not.toHaveValue("");
    });

    test("Falta un campo obligatorio", async ({ page }) => {
      // Cuando Ana deja vacía la ciudad
      await page.getByLabel("Nombre").fill("Ana");
      await page.getByLabel("Apellidos").fill("López");
      await page.getByLabel("Teléfono").fill("611223344");
      await page.getByLabel("Calle y número").fill("C/ Colón 10");
      await page.getByLabel("Código postal").fill("46004");
      await page.getByRole("button", { name: "Continuar" }).click();

      // Entonces ve el mensaje «La ciudad es obligatoria»
      await expect(page.getByText("La ciudad es obligatoria")).toBeVisible();
      // Y no puede continuar
      await expect(page.getByRole("status")).toHaveCount(0);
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
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});

// Fixme: the button «Realizar pedido» does nothing yet (FUR-41)
test.describe("FUR-41 Confirmar el pedido", () => {
  test.fixme("Compra correcta", async ({ page }) => {
    // Dado que Ana ha iniciado sesión y tiene 2 "Silla Nora" en el carrito
    await logInToShop(page, ANA.email);
    await page.goto("/products/d0000000-0000-4000-8000-000000000001");
    await page.getByLabel("Cantidad").fill("2");
    await page.getByRole("button", { name: "Añadir al carrito" }).click();

    // Cuando confirma el pedido
    await page.goto("/checkout");
    await page.getByLabel("Nombre").fill("Ana");
    await page.getByLabel("Apellidos").fill("López");
    await page.getByLabel("Teléfono").fill("611223344");
    await page.getByLabel("Calle y número").fill("C/ Colón 10");
    await page.getByLabel("Ciudad").fill("Valencia");
    await page.getByLabel("Código postal").fill("46004");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Realizar pedido" }).click();

    // Entonces se crea un pedido con total 250 € y el carrito se vacía
    await expect(page.getByText(/250,00\s€/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Carrito", exact: true })).toBeVisible();
  });
});
