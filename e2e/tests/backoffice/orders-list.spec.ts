import { LUIS, expect, logInToBackoffice, test } from "../fixtures";

// "2/12/2026" and "13:33" -> "2026-12-02 13:33", so two dates can be compared as text
function toSortableDate(date: string, time: string) {
  const [day, month, year] = date.split("/");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${time}`;
}

// FUR-50 Ver el listado de pedidos en el backoffice
test.describe("FUR-50 Orders list in the backoffice", () => {
  test.beforeEach(async ({ page }) => {
    await logInToBackoffice(page, LUIS.email);
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("See all the orders", async ({ page }) => {
    await page.goto("/orders");

    await expect(page.getByRole("heading", { name: "Pedidos", exact: true })).toBeVisible();
    for (const column of ["Pedido", "Cliente", "Fecha", "Productos", "Total", "Estado"]) {
      await expect(page.getByRole("columnheader", { name: column, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: /^Todos/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Newest first. We do not check how many orders there are: other tests create orders
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    const dates: string[] = [];
    for (const row of await rows.all()) {
      // The 3rd cell has the date and the time, each one in its own <span>
      const [date, time] = await row.getByRole("cell").nth(2).locator("span").allInnerTexts();
      dates.push(toSortableDate(date, time));
    }
    const newestFirst = [...dates].sort().reverse();
    expect(dates).toEqual(newestFirst);
  });

  // FIXME FUR-107: el backoffice no envía captchaToken al login (400). Pendiente de decidir con el profesor.
  test.fixme("Filter by status", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    const cancelledOrders = page.waitForResponse((response) =>
      response.url().includes("status=CANCELLED"),
    );
    await page.getByRole("button", { name: /^Cancelado/ }).click();
    await cancelledOrders;

    // The 6th column is the status
    const statuses = page.locator("tbody tr td:nth-child(6)");
    await expect(statuses.first()).toBeVisible();
    for (const status of await statuses.allInnerTexts()) {
      expect(status).toBe("Cancelado");
    }
  });
});
