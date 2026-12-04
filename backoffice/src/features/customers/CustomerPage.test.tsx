import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatTime } from "../../lib/dates";
import { renderWithProviders } from "../../test/renderWithProviders";
import { CustomerPage } from "./CustomerPage";
import {
  type AdminUserDetail,
  useGetAdminUserQuery,
  useUpdateUserStatusMutation,
} from "./customersApi";

vi.mock("./customersApi", () => ({
  useGetAdminUserQuery: vi.fn(),
  useUpdateUserStatusMutation: vi.fn(),
}));
const mockedQuery = vi.mocked(useGetAdminUserQuery);
const mockedMutation = vi.mocked(useUpdateUserStatusMutation);
const updateUserStatus = vi.fn();

// RTK Query mutations return a promise-like object; .unwrap() gives the result or throws the API error
function apiAccepts() {
  updateUserStatus.mockReturnValue({ unwrap: () => Promise.resolve({}) });
}

function apiRejects(message: string) {
  updateUserStatus.mockReturnValue({
    unwrap: () => Promise.reject({ status: 400, data: { message } }),
  });
}

function answer(user: AdminUserDetail | undefined, error?: { status: number | string }) {
  mockedQuery.mockReturnValue({
    data: user,
    isLoading: false,
    isError: error !== undefined,
    error,
  } as unknown as ReturnType<typeof useGetAdminUserQuery>);
}

const ana: AdminUserDetail = {
  id: "a0000000-0000-4000-8000-000000000002",
  name: "Ana",
  lastName: "López",
  email: "ana@mail.com",
  phone: "611223344",
  role: "CUSTOMER",
  status: "ACTIVE",
  createdAt: "2026-10-03T09:00:00.000Z",
  address: {
    street: "Calle Colón 12, 3º",
    city: "Valencia",
    province: "Valencia",
    postalCode: "46001",
    country: "ES",
  },
  orders: [
    {
      id: "f0000000-0000-4000-8000-000000000002",
      orderDate: "2026-11-15T10:05:00.000Z",
      status: "PENDING",
      productsCount: 3,
      total: 269.36,
    },
    {
      id: "f0000000-0000-4000-8000-000000000001",
      orderDate: "2026-11-02T17:30:00.000Z",
      status: "DELIVERED",
      productsCount: 2,
      total: 395.2,
    },
  ],
  ordersCount: 2,
  totalSpent: 664.56,
};

const pedro: AdminUserDetail = {
  ...ana,
  id: "a0000000-0000-4000-8000-000000000003",
  name: "Pedro",
  lastName: "García",
  email: "pedro@mail.com",
  address: null,
  orders: [],
  ordersCount: 0,
  totalSpent: 0,
};

describe("CustomerPage", () => {
  beforeEach(() => {
    mockedQuery.mockReset();
    updateUserStatus.mockReset();
    apiAccepts();
    mockedMutation.mockReturnValue([
      updateUserStatus,
      { isLoading: false },
    ] as unknown as ReturnType<typeof useUpdateUserStatusMutation>);
  });

  it("See the customer detail", () => {
    // Dado: Ana tiene dirección habitual y 2 pedidos
    answer(ana);

    // Cuando: Luis abre su ficha
    renderWithProviders(<CustomerPage />);

    // Entonces: ve sus datos, su dirección, la cabecera con alta, pedidos y gasto, y su historial
    expect(screen.getByRole("heading", { level: 1, name: "Ana López" })).toBeInTheDocument();
    expect(screen.getAllByText("ana@mail.com").length).toBeGreaterThan(0);
    expect(screen.getByText("611223344")).toBeInTheDocument();
    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(screen.getByText("Calle Colón 12, 3º")).toBeInTheDocument();
    expect(screen.getByText("Cliente desde 03/10/2026")).toBeInTheDocument();
    expect(screen.getByText("2 pedidos")).toBeInTheDocument();
    expect(screen.getByText("664,56 €")).toBeInTheDocument();
    expect(screen.getByText("269,36 €")).toBeInTheDocument();
    expect(screen.getByText("395,20 €")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Entregado")).toBeInTheDocument();

    // Y la hora de cada pedido (formatTime: the expected text does not depend on the time zone)
    expect(screen.getByText(formatTime(ana.orders[0].orderDate))).toBeInTheDocument();
    expect(screen.getByText(formatTime(ana.orders[1].orderDate))).toBeInTheDocument();

    // Y "Ver pedido" lleva al detalle de cada pedido
    const links = screen.getAllByRole("link", { name: "Ver pedido" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", `/orders/${ana.orders[0].id}`);
  });

  it("A cancelled order does not count as spent", () => {
    // Dado: el único pedido de Javier está cancelado
    answer({
      ...ana,
      name: "Javier",
      lastName: "Ruiz",
      orders: [{ ...ana.orders[1], status: "CANCELLED", total: 1084.9 }],
      ordersCount: 1,
      totalSpent: 0,
    });

    // Cuando: Luis abre su ficha
    renderWithProviders(<CustomerPage />);

    // Entonces: 1 pedido, 0,00 € gastados y el pedido como "Cancelado"
    expect(screen.getByText("1 pedido")).toBeInTheDocument();
    expect(screen.getByText("0,00 €")).toBeInTheDocument();
    expect(screen.getByText("Cancelado")).toBeInTheDocument();
  });

  it("Customer without orders", () => {
    // Dado: Pedro no tiene pedidos ni dirección habitual
    answer(pedro);

    // Cuando: Luis abre su ficha
    renderWithProviders(<CustomerPage />);

    // Entonces: ve los dos mensajes
    expect(screen.getByText("Este cliente todavía no tiene pedidos")).toBeInTheDocument();
    expect(screen.getByText("Sin dirección habitual")).toBeInTheDocument();
  });

  it("User that does not exist", () => {
    // Dado: la API responde con error (404)
    answer(undefined, { status: 404 });

    // Cuando: Luis abre la ficha
    renderWithProviders(<CustomerPage />);

    // Entonces: ve el mensaje
    expect(screen.getByText("Usuario no encontrado")).toBeInTheDocument();
  });

  it("shows a generic message when the API fails for another reason", () => {
    answer(undefined, { status: 500 });

    renderWithProviders(<CustomerPage />);

    expect(screen.getByText("No se ha podido cargar el cliente")).toBeInTheDocument();
    expect(screen.queryByText("Usuario no encontrado")).not.toBeInTheDocument();
  });

  it("does not ask the API when the URL has no user id", () => {
    answer(undefined);

    renderWithProviders(<CustomerPage />);

    expect(mockedQuery).toHaveBeenLastCalledWith("", { skip: true });
  });

  it("Deactivate a customer", async () => {
    const user = userEvent.setup();
    answer(ana);
    renderWithProviders(<CustomerPage />);

    await user.click(screen.getByRole("button", { name: "Desactivar cuenta" }));

    expect(updateUserStatus).toHaveBeenCalledWith({ id: ana.id, status: "INACTIVE" });
  });

  it("Activate a pending account", async () => {
    const user = userEvent.setup();
    const diego = {
      ...pedro,
      id: "a0000000-0000-4000-8000-000000000011",
      name: "Diego",
      lastName: "Torres",
      status: "PENDING" as const,
    };
    answer(diego);
    renderWithProviders(<CustomerPage />);

    await user.click(screen.getByRole("button", { name: "Activar cuenta" }));

    expect(updateUserStatus).toHaveBeenCalledWith({ id: diego.id, status: "ACTIVE" });
  });

  it("Reactivate a customer", async () => {
    const user = userEvent.setup();
    const pablo = {
      ...pedro,
      id: "a0000000-0000-4000-8000-000000000009",
      name: "Pablo",
      lastName: "Moreno",
      status: "INACTIVE" as const,
    };
    answer(pablo);
    renderWithProviders(<CustomerPage />);

    await user.click(screen.getByRole("button", { name: "Activar cuenta" }));

    expect(updateUserStatus).toHaveBeenCalledWith({ id: pablo.id, status: "ACTIVE" });
  });

  it("An admin cannot deactivate their own account", async () => {
    const user = userEvent.setup();
    const luis = {
      ...pedro,
      id: "a0000000-0000-4000-8000-000000000001",
      name: "Luis",
      lastName: "Martínez",
      role: "ADMIN" as const,
    };
    answer(luis);
    apiRejects("No puedes desactivar tu propia cuenta");
    renderWithProviders(<CustomerPage />);

    await user.click(screen.getByRole("button", { name: "Desactivar cuenta" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No puedes desactivar tu propia cuenta",
    );
  });
});
