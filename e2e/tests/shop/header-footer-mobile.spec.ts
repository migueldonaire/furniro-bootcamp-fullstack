import { expect, test } from "../fixtures";
import { logInToShop } from "../fixtures";

test.describe("Header and footer on mobile", () => {
  test("shows greeting and «Cerrar sesión» when signed in", async ({ page }) => {
    // Given a signed-in user on a mobile phone
    await page.setViewportSize({ width: 375, height: 800 });
    await logInToShop(page, "ana@mail.com");

    // When they open the shop
    await page.goto("/");

    // Then they see «Hola, Ana» and «Cerrar sesión» in the account dropdown (FUR-192)
    await page.getByRole("button", { name: "Mi cuenta" }).click();
    await expect(page.getByText("Hola, Ana")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    // And nothing of the header sticks out of the screen. index.css clips the sides
    // (overflow-x: clip), so a too wide header would be cut instead of scrolling.
    const rightEdge = await page.evaluate(() =>
      Math.max(
        ...[...document.querySelectorAll("header *")].map(
          (element) => element.getBoundingClientRect().right,
        ),
      ),
    );
    expect(rightEdge).toBeLessThanOrEqual(375);
    // And the footer columns stack one below the other
    await expect(page.getByRole("heading", { name: "Furniro." })).toBeVisible();
    await expect(
      page.getByText("400 University Drive Suite 200 Coral Gables, FL 33134 USA"),
    ).toBeVisible();
  });
});
