import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// FUR-52 Cambiar el estado de un pedido.
// Only the scenarios that the API rejects: they change nothing in the database,
// so the seed stays the same for the other tests.
test.describe("FUR-52 Cambiar el estado de un pedido", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("Un pedido enviado no se puede cancelar", async ({ page }) => {
    // Dado que el pedido de Lucía está "Enviado" (seed)
    await page.goto("/orders/f0000000-0000-4000-8000-000000000004");
    const statusCard = page.getByRole("region", { name: "Estado del pedido" });

    // Cuando Luis intenta cancelarlo
    await statusCard.getByLabel("Cambiar estado").selectOption({ label: "Cancelado" });
    await statusCard.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje «Solo se pueden cancelar pedidos pendientes»
    await expect(statusCard.getByRole("alert")).toHaveText(
      "Solo se pueden cancelar pedidos pendientes",
    );
  });

  test("No se puede volver atrás", async ({ page }) => {
    // Dado que el pedido de Ana está "Entregado" (seed)
    await page.goto("/orders/f0000000-0000-4000-8000-000000000001");
    const statusCard = page.getByRole("region", { name: "Estado del pedido" });

    // Cuando Luis intenta cambiarlo a "Pendiente"
    await statusCard.getByLabel("Cambiar estado").selectOption({ label: "Pendiente" });
    await statusCard.getByRole("button", { name: "Guardar estado" }).click();

    // Entonces ve el mensaje «No se puede pasar de Entregado a Pendiente»
    await expect(statusCard.getByRole("alert")).toHaveText(
      "No se puede pasar de Entregado a Pendiente",
    );
  });
});
