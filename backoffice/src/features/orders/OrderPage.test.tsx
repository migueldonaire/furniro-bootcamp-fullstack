import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { OrderPage } from "./OrderPage";
import {
  type AdminOrderDetail,
  useGetAdminOrderQuery,
  useUpdateOrderStatusMutation,
} from "./ordersApi";

vi.mock("./ordersApi", () => ({
  useGetAdminOrderQuery: vi.fn(),
  useUpdateOrderStatusMutation: vi.fn(),
}));
const mockedQuery = vi.mocked(useGetAdminOrderQuery);
const mockedMutation = vi.mocked(useUpdateOrderStatusMutation);
const updateOrderStatus = vi.fn();

function mutationAnswers(error?: unknown) {
  mockedMutation.mockReturnValue([
    updateOrderStatus,
    { isLoading: false, error },
  ] as unknown as ReturnType<typeof useUpdateOrderStatusMutation>);
}

function answer(order: AdminOrderDetail | undefined, isError = false) {
  mockedQuery.mockReturnValue({
    data: order,
    isLoading: false,
    isError,
  } as unknown as ReturnType<typeof useGetAdminOrderQuery>);
}

const anaOrder: AdminOrderDetail = {
  id: "f0000000-0000-4000-8000-000000000001",
  orderDate: "2026-11-10T10:00:00.000Z",
  status: "PENDING",
  shippingCost: 8,
  currency: "EUR",
  customer: { name: "Ana López", email: "ana@mail.com", phone: "611223344" },
  address: {
    fullName: "Ana López",
    phone: "611223344",
    street: "Calle Mayor 1",
    city: "Madrid",
    province: "Madrid",
    postalCode: "28001",
    country: "ES",
  },
  lines: [
    {
      id: "f2000000-0000-4000-8000-000000000001",
      productName: "Silla Nora",
      sku: "FUR-SIL-001",
      quantity: 2,
      unitPrice: 100,
      taxRate: 21,
      imageUrl: null,
    },
  ],
  total: 250, // la API ya lo manda calculado: 2 x 121 + 8
};

describe("OrderPage", () => {
  beforeEach(() => {
    mockedQuery.mockReset();
    updateOrderStatus.mockReset();
    mutationAnswers();
  });

  it("shows the customer, the products, the address and the total", () => {
    // Dado: el pedido de Ana
    answer(anaOrder);

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: ve sus datos, el envío y el total (2 x 121 + 8 = 250)
    // (nombre y teléfono salen dos veces: en "Cliente" y en "Dirección de entrega")
    expect(screen.getAllByText("Ana López")).toHaveLength(2);
    expect(screen.getAllByText("611223344")).toHaveLength(2);
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(screen.getByText("FUR-SIL-001")).toBeInTheDocument();
    expect(screen.getByText("Calle Mayor 1")).toBeInTheDocument();
    expect(screen.getByText("8,00 €")).toBeInTheDocument();
    expect(screen.getByText("250,00 €")).toBeInTheDocument();
  });

  it("shows the price of the line as it was when the order was made", () => {
    // Dado: la línea guarda 100 € sin IVA
    answer(anaOrder);

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: la línea muestra 100,00 €
    expect(screen.getByText("100,00 €")).toBeInTheDocument();
  });

  it("shows a message when the order does not exist", () => {
    // Dado: la API responde con error (404)
    answer(undefined, true);

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: ve el mensaje
    expect(screen.getByText("Pedido no encontrado")).toBeInTheDocument();
  });

  it("only offers the allowed status changes", () => {
    // Dado: el pedido de Ana está "Pendiente"
    answer(anaOrder);

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: puede pasar a "Enviado" o "Cancelado", pero no a "Entregado"
    expect(screen.getByRole("option", { name: "Enviado" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Cancelado" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Entregado" })).not.toBeInTheDocument();
  });

  it("saves the chosen status", async () => {
    // Dado: el pedido de Ana está "Pendiente"
    const user = userEvent.setup();
    answer(anaOrder);
    renderWithProviders(<OrderPage />);

    // Cuando: Luis elige "Enviado" y guarda
    await user.selectOptions(screen.getByLabelText("Cambiar estado"), "Enviado");
    await user.click(screen.getByRole("button", { name: "Guardar estado" }));

    // Entonces: se pide a la API el cambio a SHIPPED
    expect(updateOrderStatus).toHaveBeenCalledWith({ id: anaOrder.id, status: "SHIPPED" });
  });

  it("shows the API error message", () => {
    // Dado: la API ha rechazado el cambio
    answer({ ...anaOrder, status: "SHIPPED" });
    mutationAnswers({
      status: 400,
      data: { message: "Solo se pueden cancelar pedidos pendientes" },
    });

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: Luis ve el mensaje
    expect(screen.getByText("Solo se pueden cancelar pedidos pendientes")).toBeInTheDocument();
  });

  it("does not let a delivered order change", () => {
    // Dado: el pedido de Ana está "Entregado"
    answer({ ...anaOrder, status: "DELIVERED" });

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: no hay cambios posibles
    expect(screen.getByText("Este pedido ya no puede cambiar de estado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar estado" })).not.toBeInTheDocument();
  });
});
