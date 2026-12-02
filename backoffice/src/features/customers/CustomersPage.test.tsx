import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { CustomersPage } from "./CustomersPage";
import { type AdminUser, useGetAdminUsersQuery } from "./customersApi";

vi.mock("./customersApi", () => ({ useGetAdminUsersQuery: vi.fn() }));
const mockedQuery = vi.mocked(useGetAdminUsersQuery);

function answer(users: AdminUser[]) {
  mockedQuery.mockReturnValue({
    data: users,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useGetAdminUsersQuery>);
}

const ana: AdminUser = {
  id: "a0000000-0000-4000-8000-000000000002",
  name: "Ana",
  lastName: "López",
  email: "ana@mail.com",
  phone: "611223344",
  role: "CUSTOMER",
  status: "ACTIVE",
  createdAt: "2026-10-03T09:00:00.000Z",
};

const luis: AdminUser = {
  id: "a0000000-0000-4000-8000-000000000001",
  name: "Luis",
  lastName: "Martínez",
  email: "luis@furniro.com",
  phone: "600111222",
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-10-01T09:00:00.000Z",
};

describe("CustomersPage", () => {
  beforeEach(() => {
    mockedQuery.mockReset();
  });

  it("Ver los clientes", () => {
    // Dado: la API devuelve a Ana y a Luis
    answer([ana, luis]);

    // Cuando: Luis abre el listado
    renderWithProviders(<CustomersPage />);

    // Entonces: ve nombre, email, teléfono, rol, estado y fecha de alta de cada cuenta
    expect(screen.getByText("Ana López")).toBeInTheDocument();
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(screen.getByText("611223344")).toBeInTheDocument();
    expect(screen.getByText("Cliente")).toBeInTheDocument();
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    expect(screen.getAllByText("Activo")).toHaveLength(2);
    expect(screen.getByText("Alta 03/10/2026")).toBeInTheDocument();
  });

  it("Filtrar por estado", async () => {
    // Dado: el listado abierto
    const user = userEvent.setup();
    answer([ana, luis]);
    renderWithProviders(<CustomersPage />);

    // Cuando: Luis filtra por "Pendientes"
    await user.selectOptions(screen.getByLabelText("Estado"), "Pendientes");

    // Entonces: se piden a la API solo las cuentas PENDING
    expect(mockedQuery).toHaveBeenLastCalledWith(expect.objectContaining({ status: "PENDING" }));
  });

  it("Buscar por nombre o email", async () => {
    // Dado: el listado abierto
    const user = userEvent.setup();
    answer([ana, luis]);
    renderWithProviders(<CustomersPage />);

    // Cuando: Luis busca "ana@"
    await user.type(screen.getByLabelText("Buscar por nombre o email"), "ana@");

    // Entonces: se pide a la API esa búsqueda (después de que deje de escribir)
    await waitFor(() =>
      expect(mockedQuery).toHaveBeenLastCalledWith(expect.objectContaining({ search: "ana@" })),
    );
  });

  it("shows a message when no account matches the filters", () => {
    answer([]);

    renderWithProviders(<CustomersPage />);

    expect(screen.getByText("No hay clientes con esos filtros")).toBeInTheDocument();
  });
});
