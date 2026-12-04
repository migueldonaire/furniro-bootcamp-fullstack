import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { MyOrdersPage } from "./MyOrdersPage";
import { useGetMyOrdersQuery } from "./myOrdersApi";

// Sustituimos el hook de RTK Query por uno falso: el test no llama a la API
vi.mock("./myOrdersApi", () => ({ useGetMyOrdersQuery: vi.fn() }));

// Fake API: returns these orders, already sorted like the real API (newest first)
function mockOrders(orders: unknown[]) {
  vi.mocked(useGetMyOrdersQuery).mockReturnValue({
    currentData: orders,
    isFetching: false,
    isError: false,
  } as never);
}

describe("Mis pedidos", () => {
  it("Escenario: Ver mis pedidos, del más reciente al más antiguo", () => {
    // Dado: Ana tiene dos pedidos
    mockOrders([
      { id: "order-2", orderDate: "2026-11-20T10:00:00.000Z", status: "SHIPPED", total: 242 },
      { id: "order-1", orderDate: "2026-10-05T10:00:00.000Z", status: "DELIVERED", total: 59.9 },
    ]);

    // Cuando: abre "Mis pedidos"
    renderWithProviders(<MyOrdersPage />);

    // Entonces: ve una fila por pedido, en el mismo orden, con su fecha, su estado y su total
    const rows = screen.getAllByRole("row").slice(1); // la primera fila son los títulos
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Enviado");
    expect(rows[0]).toHaveTextContent("242,00 €");
    expect(rows[0].querySelector("time")).toHaveAttribute("dateTime", "2026-11-20T10:00:00.000Z");
    expect(rows[1]).toHaveTextContent("Entregado");
    expect(rows[1]).toHaveTextContent("59,90 €");
  });

  it("Escenario: Cliente sin pedidos", () => {
    // Dado: Pedro no tiene ningún pedido
    mockOrders([]);

    // Cuando: abre "Mis pedidos"
    renderWithProviders(<MyOrdersPage />);

    // Entonces: ve un mensaje en vez de la tabla
    expect(screen.getByText("Todavía no has hecho ningún pedido")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows six orders per page and lets the customer go back", () => {
    mockOrders(
      Array.from({ length: 7 }, (_, index) => ({
        id: `order-${index + 1}`,
        orderDate: "2026-11-20T10:00:00.000Z",
        status: "SHIPPED",
        total: 242,
      })),
    );
    renderWithProviders(<MyOrdersPage />);

    expect(screen.getAllByRole("rowheader")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(screen.getAllByRole("rowheader")).toHaveLength(1);
    expect(screen.getByRole("rowheader", { name: "#order-7" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(screen.getAllByRole("rowheader")).toHaveLength(6);
    expect(screen.getByRole("rowheader", { name: "#order-1" })).toBeVisible();
  });
});
