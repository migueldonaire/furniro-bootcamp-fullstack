import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { OrdersPage } from "./OrdersPage";
import {
  type AdminOrder,
  type AdminOrderCounts,
  useGetAdminOrderCountsQuery,
  useGetAdminOrdersQuery,
} from "./ordersApi";
import { ORDERS_PAGE_LIMIT } from "../../app/app";

vi.mock("./ordersApi", () => ({
  useGetAdminOrdersQuery: vi.fn(),
  useGetAdminOrderCountsQuery: vi.fn(),
}));
const mockedQuery = vi.mocked(useGetAdminOrdersQuery);
const mockedCountsQuery = vi.mocked(useGetAdminOrderCountsQuery);

function answerCounts(counts: AdminOrderCounts | undefined) {
  mockedCountsQuery.mockReturnValue({ currentData: counts } as unknown as ReturnType<
    typeof useGetAdminOrderCountsQuery
  >);
}

function answer(orders: AdminOrder[], total = orders.length, page = 1, totalPages = 1) {
  mockedQuery.mockReturnValue({
    currentData: {
      items: orders,
      total,
      page,
      limit: ORDERS_PAGE_LIMIT,
      totalPages,
    },
    isFetching: false,
    isError: false,
  } as unknown as ReturnType<typeof useGetAdminOrdersQuery>);
}

const lauraOrder: AdminOrder = {
  id: "f0000000-0000-4000-8000-000000000012",
  orderDate: "2026-11-17T12:00:00.000Z",
  status: "SHIPPED",
  customerName: "Laura Romero",
  customerEmail: "laura@mail.com",
  total: 425.45,
  products: [
    {
      id: "f1000000-0000-4000-8000-000000000022",
      name: "Estantería Lira",
      quantity: 1,
      imageUrl: null,
    },
  ],
};

describe("OrdersPage", () => {
  beforeEach(() => {
    mockedQuery.mockReset();
    mockedCountsQuery.mockReset();
    // By default the counts have not arrived yet (the tabs show no number)
    answerCounts(undefined);
  });

  it("shows at most 2 photos and +N for the rest of the products", () => {
    // Dado: un pedido con 3 productos, todos con foto
    answer([
      {
        ...lauraOrder,
        products: [
          {
            id: "p1",
            name: "Estantería Lira",
            quantity: 1,
            imageUrl: "https://example.com/lira.jpg",
          },
          { id: "p2", name: "Espejo Sol", quantity: 1, imageUrl: "https://example.com/espejo.jpg" },
          {
            id: "p3",
            name: "Jarrón Brisa",
            quantity: 3,
            imageUrl: "https://example.com/jarron.jpg",
          },
        ],
      },
    ]);

    // Cuando: se pinta el listado
    renderWithProviders(<OrdersPage />);

    // Entonces: se ven las 2 primeras fotos, la tercera no, "+1" y "3 productos"
    expect(screen.getByAltText("Estantería Lira")).toBeInTheDocument();
    expect(screen.getByAltText("Espejo Sol")).toBeInTheDocument();
    expect(screen.queryByAltText("Jarrón Brisa")).not.toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("3 productos")).toBeInTheDocument();
  });

  it("links each order to its detail page", () => {
    // Dado: el pedido de Laura
    answer([lauraOrder]);

    // Cuando: se pinta el listado
    renderWithProviders(<OrdersPage />);

    // Entonces: "Ver detalles" lleva a /orders/<id>
    expect(screen.getByRole("link", { name: "Ver detalles" })).toHaveAttribute(
      "href",
      "/orders/f0000000-0000-4000-8000-000000000012",
    );
  });

  it("shows each order with date, customer, status and total", () => {
    answer([lauraOrder]);

    renderWithProviders(<OrdersPage />);

    expect(screen.getByText("17/11/2026")).toBeInTheDocument();
    expect(screen.getByText("Laura Romero")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Enviado" })).toBeInTheDocument();
    expect(screen.getByText("425,45 €")).toBeInTheDocument();
  });

  it("asks only for the pending orders when the admin filters by Pendiente", async () => {
    answer([lauraOrder]);
    renderWithProviders(<OrdersPage />);

    await userEvent.click(screen.getByRole("button", { name: /Pendiente/ }));

    expect(mockedQuery).toHaveBeenCalledWith(
      {
        status: "PENDING",
        search: undefined,
        page: 1,
        limit: ORDERS_PAGE_LIMIT,
      },
      { skip: false },
    );
  });

  it("asks for the selected page when the admin clicks page 2", async () => {
    answer([lauraOrder], 25, 1, 3);
    renderWithProviders(<OrdersPage />);

    await userEvent.click(screen.getByRole("button", { name: "2" }));

    expect(mockedQuery).toHaveBeenCalledWith(
      {
        status: undefined,
        search: undefined,
        page: 2,
        limit: ORDERS_PAGE_LIMIT,
      },
      { skip: false },
    );
  });

  it("asks for the orders between two dates", async () => {
    // Dado: la página con pedidos
    answer([lauraOrder]);
    renderWithProviders(<OrdersPage />);

    // Cuando: el admin elige "desde" y "hasta"
    await userEvent.type(screen.getByLabelText("Desde"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("Hasta"), "2026-11-15");

    // Entonces: la tabla pide los pedidos de esas fechas, desde la página 1
    expect(mockedQuery).toHaveBeenCalledWith(
      {
        status: undefined,
        search: undefined,
        from: "2026-11-01",
        to: "2026-11-15",
        page: 1,
        limit: ORDERS_PAGE_LIMIT,
      },
      { skip: false },
    );
  });

  it("warns when «Desde» is after «Hasta» and does not ask the API", async () => {
    // Dado: la página con pedidos
    answer([lauraOrder]);
    renderWithProviders(<OrdersPage />);

    // Cuando: el admin escribe a mano "desde" 20/11 y "hasta" 10/11
    await userEvent.type(screen.getByLabelText("Desde"), "2026-11-20");
    await userEvent.type(screen.getByLabelText("Hasta"), "2026-11-10");

    // Entonces: sale el aviso y las dos peticiones se saltan (skip: true)
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La fecha «Desde» no puede ser posterior a «Hasta».",
    );
    expect(mockedQuery).toHaveBeenLastCalledWith(expect.anything(), { skip: true });
    expect(mockedCountsQuery).toHaveBeenLastCalledWith(expect.anything(), { skip: true });
  });

  it("shows how many orders each status tab has, with a single request", () => {
    // Dado: la API de contadores responde 4 pendientes, 3 enviados, 4 entregados y 1 cancelado
    answer([lauraOrder]);
    answerCounts({ PENDING: 4, SHIPPED: 3, DELIVERED: 4, CANCELLED: 1 });

    // Cuando: se pinta la página
    renderWithProviders(<OrdersPage />);

    // Entonces: los contadores se piden una vez, con los filtros pero sin estado
    expect(mockedCountsQuery).toHaveBeenCalledWith(
      { search: undefined, from: undefined, to: undefined },
      { skip: false },
    );
    // Y la lista ya no se pide con limit 1 (las 5 peticiones antiguas)
    expect(mockedQuery).not.toHaveBeenCalledWith(
      expect.objectContaining({ limit: 1 }),
      expect.anything(),
    );
    // Y cada pestaña muestra su número; "Todos" es la suma (4 + 3 + 4 + 1 = 12)
    expect(screen.getByRole("button", { name: /Pendiente\s*4/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancelado\s*1/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Todos\s*12/ })).toBeInTheDocument();
  });

  it("while the new filter is loading it shows Cargando, not the list of the previous filter", () => {
    // Dado: RTK Query está pidiendo la lista del filtro nuevo (todavía no hay datos de este filtro)
    mockedQuery.mockReturnValue({
      currentData: undefined,
      isFetching: true,
      isError: false,
    } as unknown as ReturnType<typeof useGetAdminOrdersQuery>);

    // Cuando: se pinta la página
    renderWithProviders(<OrdersPage />);

    // Entonces: sale "Cargando..." y no hay tabla (ni la vieja ni ninguna)
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("if the request fails it shows the error without the old table", () => {
    // Dado: la petición del filtro nuevo ha fallado
    mockedQuery.mockReturnValue({
      currentData: undefined,
      isFetching: false,
      isError: true,
    } as unknown as ReturnType<typeof useGetAdminOrdersQuery>);

    // Cuando: se pinta la página
    renderWithProviders(<OrdersPage />);

    // Entonces: sale el error y no hay tabla debajo
    expect(screen.getByText("No se han podido cargar los pedidos.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("with filters and no results it says there are no orders with these filters", async () => {
    // Dado: la API no devuelve pedidos
    answer([]);
    renderWithProviders(<OrdersPage />);

    // Cuando: el admin filtra por "Cancelado"
    await userEvent.click(screen.getByRole("button", { name: /Cancelado/ }));

    // Entonces: no dice "Todavía no hay pedidos" (sí los hay, pero no con este filtro)
    expect(screen.getByText("No hay pedidos con estos filtros")).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay pedidos")).not.toBeInTheDocument();
  });

  it("shows a message when there are no orders", () => {
    answer([]);

    renderWithProviders(<OrdersPage />);

    expect(screen.getByText("Todavía no hay pedidos")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
