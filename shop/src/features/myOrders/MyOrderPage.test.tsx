import { screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { MyOrderPage } from "./MyOrderPage";
import { useGetMyOrderQuery } from "./myOrdersApi";

vi.mock("./myOrdersApi", () => ({ useGetMyOrderQuery: vi.fn() }));

const order = {
  id: "order-1",
  orderDate: "2026-11-02T17:30:00Z",
  status: "PENDING" as const,
  customer: { fullName: "Ana López", email: "ana@mail.com", phone: "611223344" },
  address: {
    fullName: "Ana López",
    phone: "611223344",
    street: "Calle Colón 10",
    city: "Valencia",
    province: null,
    postalCode: "46004",
    country: "ES",
  },
  lines: [
    {
      id: "line-1",
      productName: "Silla Nora",
      sku: "FUR-SIL-001",
      quantity: 2,
      unitPrice: 100,
      taxRate: 21,
      imageUrl: "/images/silla-nora.jpg",
    },
  ],
  subtotal: 200,
  vat: 42,
  shippingCost: 8,
  total: 250,
};

function renderOrder() {
  return renderWithProviders(
    <Routes>
      <Route path="/my-orders/:orderId" element={<MyOrderPage />} />
    </Routes>,
    "/my-orders/order-1",
  );
}

describe("MyOrderPage", () => {
  it("shows the ordered items, delivery address and price breakdown", () => {
    vi.mocked(useGetMyOrderQuery).mockReturnValue({
      currentData: order,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderOrder();

    expect(useGetMyOrderQuery).toHaveBeenCalledWith("order-1");
    const line = within(screen.getByRole("row", { name: /Silla Nora/ }));
    expect(line.getByRole("cell", { name: "2" })).toBeVisible();
    expect(line.getByRole("cell", { name: /100,00\s*€/ })).toBeVisible();
    expect(line.getByRole("img", { name: "Foto de Silla Nora" })).toHaveAttribute(
      "src",
      "/images/silla-nora.jpg",
    );
    for (const [label, amount] of [
      ["Subtotal", "200,00 €"],
      ["IVA", "42,00 €"],
      ["Envío", "8,00 €"],
      ["Total", "250,00 €"],
    ]) {
      expect(screen.getByText(label, { selector: "dt" }).nextElementSibling).toHaveTextContent(
        amount,
      );
    }
    expect(
      within(screen.getByRole("region", { name: "Estado del pedido" })).getByText("Pendiente"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Cliente" })).getByText("ana@mail.com"),
    ).toBeVisible();
    expect(screen.getByText(/Calle Colón 10/)).toHaveTextContent("46004 Valencia");
  });

  it("shows the not-found message when the order is inaccessible", () => {
    vi.mocked(useGetMyOrderQuery).mockReturnValue({
      error: { status: 404, data: {} },
      isFetching: false,
      refetch: vi.fn(),
    });

    renderOrder();

    expect(screen.getByRole("alert")).toHaveTextContent("Pedido no encontrado");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders a historical order line from the order response", () => {
    vi.mocked(useGetMyOrderQuery).mockReturnValue({
      currentData: {
        ...order,
        lines: [{ ...order.lines[0], productName: "Silla del catálogo antiguo", unitPrice: 75 }],
        subtotal: 150,
        vat: 31.5,
        total: 189.5,
      },
      isFetching: false,
      refetch: vi.fn(),
    });

    renderOrder();

    const line = within(screen.getByRole("row", { name: /Silla del catálogo antiguo/ }));
    expect(line.getByRole("cell", { name: /75,00\s*€/ })).toBeVisible();
  });
});
