import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "2/12/2026" and "13:33" -> "2026-12-02 13:33", so two dates can be compared as text
function toSortableDate(date: string, time: string) {
  const [day, month, year] = date.split("/");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${time}`;
}

// FUR-50 Ver el listado de pedidos en el backoffice
test.describe("FUR-50 Ver el listado de pedidos", () => {
  // Luis (administrador) ha iniciado sesión
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  test("Ver todos los pedidos", async ({ page }) => {
    // Cuando Luis abre la página de pedidos
    await page.goto("/orders");

    // Entonces ve la tabla con el número, el cliente, la fecha, los productos, el total y el estado
    await expect(page.getByRole("heading", { name: "Pedidos", exact: true })).toBeVisible();
    for (const column of ["Pedido", "Cliente", "Fecha", "Productos", "Total", "Estado"]) {
      await expect(page.getByRole("columnheader", { name: column, exact: true })).toBeVisible();
    }

    // Y salen los pedidos de todos los estados (la pestaña «Todos» está marcada)
    await expect(page.getByRole("button", { name: /^Todos/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Y van del más reciente al más antiguo (no miramos cuántos hay: otros tests crean pedidos)
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    const dates: string[] = [];
    for (const row of await rows.all()) {
      // The 3rd cell has two lines: the date and the time
      const [date, time] = await row.getByRole("cell").nth(2).locator("div").allInnerTexts();
      dates.push(toSortableDate(date, time));
    }
    const newestFirst = [...dates].sort().reverse();
    expect(dates).toEqual(newestFirst);
  });

  test("Filtrar por estado", async ({ page }) => {
    // Dado que Luis está en la página de pedidos
    await page.goto("/orders");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    // Cuando pulsa la pestaña «Cancelado»
    const cancelledOrders = page.waitForResponse((response) =>
      response.url().includes("status=CANCELLED"),
    );
    await page.getByRole("button", { name: /^Cancelado/ }).click();
    await cancelledOrders;

    // Entonces solo ve pedidos cancelados (la 6ª columna es el estado)
    const statuses = page.locator("tbody tr td:nth-child(6)");
    await expect(statuses.first()).toBeVisible();
    for (const status of await statuses.allInnerTexts()) {
      expect(status).toBe("Cancelado");
    }
  });
});
