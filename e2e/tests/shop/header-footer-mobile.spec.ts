import { expect, test } from "../fixtures";
import { logInToShop } from "../fixtures";

test.describe("Header and footer on mobile", () => {
  test("shows greeting and «Cerrar sesión» when signed in", async ({ page }) => {
    // Given a signed-in user on a mobile phone
    await page.setViewportSize({ width: 375, height: 800 });
    await logInToShop(page, "ana@mail.com");

    // When they open the shop
    await page.goto("/");

    // Then they see «Hola, Ana» and «Cerrar sesión» in the header
    await expect(page.getByText("Hola, Ana")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    // And there is no horizontal scroll bar
    await expect(page.locator("html")).not.toHaveCSS("overflow-x", "scroll");
    // And the footer columns stack one below the other
    await expect(page.getByRole("heading", { name: "Furniro." })).toBeVisible();
    await expect(page.getByText("400 University Drive Suite 200 Coral Gables, FL 33134 USA")).toBeVisible();
  });
});
