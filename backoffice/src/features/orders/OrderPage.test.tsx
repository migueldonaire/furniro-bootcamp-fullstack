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

// RTK Query mutations return a promise-like object; .unwrap() gives the result or throws the API error
function apiAccepts() {
  updateOrderStatus.mockReturnValue({ unwrap: () => Promise.resolve({}) });
}

function apiRejects(message: string) {
  updateOrderStatus.mockReturnValue({
    unwrap: () => Promise.reject({ status: 400, data: { message } }),
  });
}

function answer(order: AdminOrderDetail | undefined, error?: { status: number | string }) {
  mockedQuery.mockReturnValue({
    data: order,
    isLoading: false,
    isError: error !== undefined,
    error,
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
    apiAccepts();
    mockedMutation.mockReturnValue([
      updateOrderStatus,
      { isLoading: false },
    ] as unknown as ReturnType<typeof useUpdateOrderStatusMutation>);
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
    answer(undefined, { status: 404 });

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: ve el mensaje
    expect(screen.getByText("Pedido no encontrado")).toBeInTheDocument();
  });

  it("shows a generic message when the API fails for another reason", () => {
    answer(undefined, { status: 500 });

    renderWithProviders(<OrderPage />);

    expect(screen.getByText("No se ha podido cargar el pedido")).toBeInTheDocument();
    expect(screen.queryByText("Pedido no encontrado")).not.toBeInTheDocument();
  });

  it("does not ask the API when the URL has no order id", () => {
    answer(undefined);

    renderWithProviders(<OrderPage />);

    expect(mockedQuery).toHaveBeenLastCalledWith("", { skip: true });
  });

  it("shows the four statuses with the current one selected", () => {
    // Dado: el pedido de Ana está "Pendiente"
    answer(anaOrder);

    // Cuando: se pinta la página
    renderWithProviders(<OrderPage />);

    // Entonces: están los 4 estados, el actual elegido y no hay nada que guardar todavía
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(screen.getByLabelText("Cambiar estado")).toHaveValue("PENDING");
    expect(screen.getByRole("button", { name: "Guardar estado" })).toBeDisabled();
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

  it("marks an allowed change in green before saving", async () => {
    // Dado: el pedido de Ana está "Pendiente"
    const user = userEvent.setup();
    answer(anaOrder);
    renderWithProviders(<OrderPage />);

    // Cuando: Luis elige "Enviado"
    await user.selectOptions(screen.getByLabelText("Cambiar estado"), "Enviado");

    // Entonces: se le avisa de que el cambio está permitido
    expect(screen.getByText("✓ Cambio permitido")).toBeInTheDocument();
    expect(screen.getByLabelText("Cambiar estado")).toHaveAttribute("aria-invalid", "false");
  });

  it("marks a not allowed change in red before saving", async () => {
    // Dado: el pedido de Ana está "Enviado"
    const user = userEvent.setup();
    answer({ ...anaOrder, status: "SHIPPED" });
    renderWithProviders(<OrderPage />);

    // Cuando: Luis elige "Pendiente"
    await user.selectOptions(screen.getByLabelText("Cambiar estado"), "Pendiente");

    // Entonces: se le avisa de que el cambio no está permitido, aunque puede intentarlo
    expect(screen.getByText("✗ Cambio no permitido")).toBeInTheDocument();
    expect(screen.getByLabelText("Cambiar estado")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Guardar estado" })).toBeEnabled();
  });

  it("A shipped order cannot be cancelled", async () => {
    // Dado: el pedido de Ana está "Enviado" y la API no deja cancelarlo
    const user = userEvent.setup();
    answer({ ...anaOrder, status: "SHIPPED" });
    apiRejects("Solo se pueden cancelar pedidos pendientes");
    renderWithProviders(<OrderPage />);

    // Cuando: Luis intenta cancelarlo
    await user.selectOptions(screen.getByLabelText("Cambiar estado"), "Cancelado");
    await user.click(screen.getByRole("button", { name: "Guardar estado" }));

    // Entonces: ve el mensaje
    expect(updateOrderStatus).toHaveBeenCalledWith({ id: anaOrder.id, status: "CANCELLED" });
    expect(
      await screen.findByText("Solo se pueden cancelar pedidos pendientes"),
    ).toBeInTheDocument();
  });

  it("Cannot go back to a previous status", async () => {
    // Dado: el pedido de Ana está "Entregado" y la API no deja volver a "Pendiente"
    const user = userEvent.setup();
    answer({ ...anaOrder, status: "DELIVERED" });
    apiRejects("No se puede pasar de Entregado a Pendiente");
    renderWithProviders(<OrderPage />);

    // Cuando: Luis intenta cambiarlo a "Pendiente"
    await user.selectOptions(screen.getByLabelText("Cambiar estado"), "Pendiente");
    await user.click(screen.getByRole("button", { name: "Guardar estado" }));

    // Entonces: ve el mensaje
    expect(updateOrderStatus).toHaveBeenCalledWith({ id: anaOrder.id, status: "PENDING" });
    expect(
      await screen.findByText("No se puede pasar de Entregado a Pendiente"),
    ).toBeInTheDocument();
  });
});
