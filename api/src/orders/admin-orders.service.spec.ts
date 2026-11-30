import { Pool } from "pg";
import { AdminOrdersService } from "./admin-orders.service";

const lauraRow = {
  id: "f0000000-0000-4000-8000-000000000012",
  order_date: new Date("2026-11-17T20:00:00Z"),
  status: "SHIPPED",
  customer_name: "Laura Romero",
  customer_email: "laura@mail.com",
  total: "425.45",
  products: [],
};

const orderWithProductsRow = {
  id: "f0000000-0000-4000-8000-000000000002",
  order_date: new Date("2026-11-15T10:05:00Z"),
  status: "PENDING",
  customer_name: "Ana López",
  customer_email: "ana@mail.com",
  total: "269.36",
  products: [
    {
      id: "f1000000-0000-4000-8000-000000000003",
      name: "Lámpara Luna",
      quantity: 1,
      imageUrl: "https://example.com/lampara-luna-1.jpg",
    },
  ],
};

describe("AdminOrdersService", () => {
  const fakePool = { query: jest.fn() };
  const service = new AdminOrdersService(fakePool as unknown as Pool);

  function mockPaginatedQuery(rows: unknown[], total = rows.length) {
    fakePool.query.mockResolvedValueOnce({ rows: [{ total }] }).mockResolvedValueOnce({ rows });
  }

  beforeEach(() => {
    fakePool.query.mockReset();
  });

  it("without status it lists every order, converted to camelCase", async () => {
    mockPaginatedQuery([lauraRow]);

    const result = await service.findAll();

    expect(result).toEqual({
      items: [
        {
          id: "f0000000-0000-4000-8000-000000000012",
          orderDate: new Date("2026-11-17T20:00:00Z"),
          status: "SHIPPED",
          customerName: "Laura Romero",
          customerEmail: "laura@mail.com",
          total: 425.45,
          products: [],
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.not.stringContaining("WHERE o."),
      [20, 0],
    );
  });

  it("with status it filters by that status", async () => {
    mockPaginatedQuery([]);

    await service.findAll("PENDING");

    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("WHERE o.status = $1"),
      ["PENDING", 20, 0],
    );
  });

  it("with search it filters by id, customer, email or product name", async () => {
    mockPaginatedQuery([]);

    await service.findAll(undefined, "ana");

    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.stringContaining("ILIKE $1"), [
      "%ana%",
    ]);
    expect(fakePool.query).toHaveBeenNthCalledWith(2, expect.stringContaining("EXISTS"), [
      "%ana%",
      20,
      0,
    ]);
  });

  it("searching #000064 searches 000064 (without the #)", async () => {
    // Dado: la base de datos no devuelve pedidos (solo nos interesa la consulta)
    mockPaginatedQuery([]);

    // Cuando: el admin busca el número tal como lo ve en la tabla, con # delante
    await service.findAll(undefined, "#000064");

    // Entonces: el parámetro de la búsqueda es "%000064%", sin el #
    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.stringContaining("ILIKE $1"), [
      "%000064%",
    ]);
  });

  it("with from and to it filters by day in Spanish time, including the whole last day", async () => {
    // Dado: la base de datos no devuelve pedidos (solo nos interesa la consulta)
    mockPaginatedQuery([]);

    // Cuando: se piden los pedidos entre el 1 y el 15 de noviembre
    await service.findAll(undefined, undefined, 1, 10, "2026-11-01", "2026-11-15");

    // Entonces: compara el día del pedido en hora de Madrid con las dos fechas
    const orderDay = "(o.order_date AT TIME ZONE 'Europe/Madrid')::date";
    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining(`${orderDay} >= $1 AND ${orderDay} <= $2`),
      ["2026-11-01", "2026-11-15", 10, 0],
    );
  });

  it("also lists orders without lines, so the list matches the total", async () => {
    // Dado: la base de datos no devuelve pedidos (solo nos interesa la consulta)
    mockPaginatedQuery([]);

    // Cuando: se pide la lista
    await service.findAll();

    // Entonces: usa LEFT JOIN, total 0 si no hay líneas y sin productos vacíos
    const sql = (fakePool.query.mock.calls as string[][])[1][0];
    expect(sql).toContain("LEFT JOIN order_lines");
    expect(sql).toContain("COALESCE(SUM(");
    expect(sql).toContain("FILTER (WHERE ol.id IS NOT NULL)");
  });

  it("applies page and limit and calculates totalPages", async () => {
    mockPaginatedQuery([], 12);

    const result = await service.findAll(undefined, undefined, 2, 5);

    expect(result).toEqual({
      items: [],
      total: 12,
      page: 2,
      limit: 5,
      totalPages: 3,
    });
    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("LIMIT $1 OFFSET $2"),
      [5, 5],
    );
  });

  it("returns an empty list when there are no orders", async () => {
    mockPaginatedQuery([]);

    const result = await service.findAll();

    expect(result).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
  });

  it("orders the list from newest to oldest", async () => {
    mockPaginatedQuery([]);

    await service.findAll();

    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("ORDER BY o.order_date DESC"),
      [20, 0],
    );
  });

  it("includes customerEmail and products when they come from the database", async () => {
    mockPaginatedQuery([orderWithProductsRow]);

    const result = await service.findAll();

    expect(result.items[0]).toMatchObject({
      id: "f0000000-0000-4000-8000-000000000002",
      customerName: "Ana López",
      customerEmail: "ana@mail.com",
      total: 269.36,
      products: [
        {
          id: "f1000000-0000-4000-8000-000000000003",
          name: "Lámpara Luna",
          quantity: 1,
          imageUrl: "https://example.com/lampara-luna-1.jpg",
        },
      ],
    });
  });

  it("returns an empty products array if products is null", async () => {
    mockPaginatedQuery([{ ...orderWithProductsRow, products: null }]);

    const result = await service.findAll();

    expect(result.items[0].products).toEqual([]);
  });

  it("searches % as normal text and ignores accents", async () => {
    // Dado: la base de datos no devuelve pedidos (solo nos interesa la consulta)
    mockPaginatedQuery([]);

    // Cuando: el admin busca "%"
    await service.findAll(undefined, "%");

    // Entonces: el % va escapado (no es un comodín) y la búsqueda ignora las tildes
    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.stringContaining("unaccent($1)"), [
      "%\\%%",
    ]);
  });

  it("counts the orders of every status in one query, with 0 for the empty ones", async () => {
    // Dado: buscando "ana" hay 4 pendientes y 1 enviado (y ningún entregado ni cancelado)
    fakePool.query.mockResolvedValueOnce({
      rows: [
        { status: "PENDING", total: 4 },
        { status: "SHIPPED", total: 1 },
      ],
    });

    // Cuando: se piden los contadores
    const counts = await service.countByStatus("ana");

    // Entonces: una sola consulta con GROUP BY y la misma búsqueda, y los estados vacíos a 0
    expect(fakePool.query).toHaveBeenCalledTimes(1);
    expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("GROUP BY o.status"), [
      "%ana%",
    ]);
    expect(counts).toEqual({ PENDING: 4, SHIPPED: 1, DELIVERED: 0, CANCELLED: 0 });
  });
});
