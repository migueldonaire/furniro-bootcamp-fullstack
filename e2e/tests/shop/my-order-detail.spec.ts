import { ANA, expect, logInToShop, test } from "../fixtures";

test("FUR-44 · opens an order from My Orders and shows its details", async ({ page }) => {
  const orderPath = "/my-orders/f0000000-0000-4000-8000-000000000001";

  await logInToShop(page, ANA.email);
  await expect
    .poll(() => page.evaluate(() => Boolean(localStorage.getItem("shop-token"))))
    .toBe(true);
  await page.goto("/my-orders");

  const orderLink = page
    .getByRole("link", { name: /Ver detalle/ })
    .and(page.locator(`[href="${orderPath}"]`));
  await orderLink.click();

  await expect(page).toHaveURL(orderPath);
  await expect(page.getByRole("heading", { name: "Detalle de mi pedido" })).toBeVisible();
  const chair = page.getByRole("row", { name: /Silla Nora/ });
  await expect(chair.getByRole("cell", { name: "2", exact: true })).toBeVisible();
  await expect(chair.getByRole("cell", { name: /100,00\s*€/ })).toBeVisible();
  await expect(chair.getByRole("img", { name: "Foto de Silla Nora" })).toHaveAttribute(
    "src",
    /silla-nora-1\.jpg$/,
  );
  await expect(page.getByText(/395,20\s*€/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Estado del pedido" }).getByText("Entregado"),
  ).toBeVisible();
  await expect(page.getByText(/Plaza Mayor 2/)).toBeVisible();

  await page.getByRole("link", { name: "Volver a mis pedidos" }).click();
  await expect(page).toHaveURL("/my-orders");
});
