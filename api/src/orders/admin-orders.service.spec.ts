import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { Pool } from "pg";
import { AdminOrdersService } from "./admin-orders.service";
import { ORDER_TOTAL_SQL } from "./order-total";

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

  it("calculates each total with the shared order total rule", async () => {
    mockPaginatedQuery([]);

    await service.findAll();

    expect(fakePool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining(`${ORDER_TOTAL_SQL} AS total`),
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

  describe("findOne", () => {
    const id = "f0000000-0000-4000-8000-000000000001";

    const anaDetailRow = {
      id,
      order_date: new Date("2026-11-10T10:00:00Z"),
      status: "PENDING",
      shipping_cost: "8.00",
      currency: "EUR",
      customer_name: "Ana López",
      customer_email: "ana@mail.com",
      customer_phone: "611223344",
      full_name: "Ana López",
      address_phone: "611223344",
      street: "Calle Mayor 1",
      city: "Madrid",
      province: "Madrid",
      postal_code: "28001",
      country: "ES",
      total: "250.00", // 2 x 121 + 8, calculated by the database with ORDER_TOTAL_SQL
    };

    const chairLineRow = {
      id: "f2000000-0000-4000-8000-000000000001",
      product_name: "Silla Nora",
      sku: "FUR-SIL-001",
      quantity: 2,
      unit_price: "100.00",
      tax_rate: "21.00",
      image_url: "https://example.com/silla-nora.jpg",
    };

    it("returns the order with customer, address and lines in camelCase", async () => {
      fakePool.query
        .mockResolvedValueOnce({ rows: [anaDetailRow] })
        .mockResolvedValueOnce({ rows: [chairLineRow] });

      const result = await service.findOne(id);

      expect(result).toEqual({
        id,
        orderDate: new Date("2026-11-10T10:00:00Z"),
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
            imageUrl: "https://example.com/silla-nora.jpg",
          },
        ],
        total: 250,
      });
      expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.stringContaining(ORDER_TOTAL_SQL), [
        id,
      ]);
    });

    it("uses the price saved in the line, not the current product price", async () => {
      // Dado: las mismas filas
      fakePool.query
        .mockResolvedValueOnce({ rows: [anaDetailRow] })
        .mockResolvedValueOnce({ rows: [chairLineRow] });

      const result = await service.findOne(id);

      expect(result.lines[0].unitPrice).toBe(100);
      expect(fakePool.query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining("FROM order_lines"),
        [id],
      );
      expect(fakePool.query).toHaveBeenNthCalledWith(2, expect.not.stringContaining("base_price"), [
        id,
      ]);
    });

    it("throws NotFoundException when the order does not exist", async () => {
      fakePool.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
      expect(fakePool.query).toHaveBeenCalledTimes(1);
    });
  });

  describe("updateStatus", () => {
    const id = "f0000000-0000-4000-8000-000000000002";
    const chairId = "d0000000-0000-4000-8000-000000000001";

    // The cancellation runs in a transaction, so it uses a client from pool.connect()
    const fakeClient = { query: jest.fn(), release: jest.fn() };
    const transactionalPool = { query: jest.fn(), connect: jest.fn() };
    const transactionalService = new AdminOrdersService(transactionalPool as unknown as Pool);

    function orderIs(status: string) {
      transactionalPool.query.mockResolvedValueOnce({ rows: [{ status }] });
    }

    beforeEach(() => {
      transactionalPool.query.mockReset();
      transactionalPool.connect.mockReset().mockResolvedValue(fakeClient);
      fakeClient.query.mockReset();
      fakeClient.release.mockReset();
    });

    it("Mark as shipped", async () => {
      // Dado: el pedido de Ana está "Pendiente"
      orderIs("PENDING");
      transactionalPool.query.mockResolvedValueOnce({ rowCount: 1 });

      // Cuando: Luis lo cambia a "Enviado"
      const result = await transactionalService.updateStatus(id, "SHIPPED");

      // Entonces: el pedido queda "Enviado"
      expect(result).toEqual({ id, status: "SHIPPED" });
      expect(transactionalPool.query).toHaveBeenLastCalledWith(
        expect.stringContaining("UPDATE orders"),
        ["SHIPPED", id, "PENDING"],
      );
    });

    it("Mark as delivered", async () => {
      // Dado: el pedido de Ana está "Enviado"
      orderIs("SHIPPED");
      transactionalPool.query.mockResolvedValueOnce({ rowCount: 1 });

      // Cuando: Luis lo cambia a "Entregado"
      const result = await transactionalService.updateStatus(id, "DELIVERED");

      // Entonces: el pedido está "Entregado"
      expect(result).toEqual({ id, status: "DELIVERED" });
      expect(transactionalPool.query).toHaveBeenLastCalledWith(
        expect.stringContaining("UPDATE orders"),
        ["DELIVERED", id, "SHIPPED"],
      );
    });

    it("Cancelling returns the stock", async () => {
      // Dado: el pedido de Ana está "Pendiente" con 2 "Silla Nora"
      orderIs("PENDING");
      fakeClient.query.mockImplementation((sql: string) =>
        sql.includes("FROM order_lines")
          ? { rows: [{ product_id: chairId, quantity: 2 }] }
          : { rows: [], rowCount: 1 },
      );

      // Cuando: Luis lo cancela
      const result = await transactionalService.updateStatus(id, "CANCELLED");

      // Entonces: el pedido está "Cancelado" y las 2 sillas vuelven al stock, todo en una transacción
      expect(result).toEqual({ id, status: "CANCELLED" });
      expect(fakeClient.query).toHaveBeenNthCalledWith(1, "BEGIN");
      expect(fakeClient.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE orders"), [
        "CANCELLED",
        id,
      ]);
      expect(fakeClient.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE products"), [
        2,
        chairId,
      ]);
      expect(fakeClient.query).toHaveBeenLastCalledWith("COMMIT");
      expect(fakeClient.release).toHaveBeenCalled();
    });

    it("Cancelling changes nothing if returning the stock fails", async () => {
      // Dado: un pedido "Pendiente" y la base de datos falla al devolver el stock
      orderIs("PENDING");
      fakeClient.query.mockImplementation((sql: string) => {
        if (sql.includes("UPDATE products")) {
          throw new Error("database error");
        }
        return sql.includes("FROM order_lines")
          ? { rows: [{ product_id: chairId, quantity: 2 }] }
          : { rows: [], rowCount: 1 };
      });

      // Cuando: Luis lo cancela
      const promise = transactionalService.updateStatus(id, "CANCELLED");

      // Entonces: se deshace todo (ROLLBACK) y el cliente se libera
      await expect(promise).rejects.toThrow("database error");
      expect(fakeClient.query).toHaveBeenLastCalledWith("ROLLBACK");
      expect(fakeClient.query).not.toHaveBeenCalledWith("COMMIT");
      expect(fakeClient.release).toHaveBeenCalled();
    });

    it("A shipped order cannot be cancelled", async () => {
      // Dado: el pedido de Ana está "Enviado"
      orderIs("SHIPPED");

      // Cuando: Luis intenta cancelarlo
      const promise = transactionalService.updateStatus(id, "CANCELLED");

      // Entonces: ve el mensaje y no se toca nada
      await expect(promise).rejects.toThrow(BadRequestException);
      await expect(promise).rejects.toThrow("Solo se pueden cancelar pedidos pendientes");
      expect(transactionalPool.query).toHaveBeenCalledTimes(1);
      expect(transactionalPool.connect).not.toHaveBeenCalled();
    });

    it("Cannot go back to a previous status", async () => {
      // Dado: el pedido de Ana está "Entregado"
      orderIs("DELIVERED");

      // Cuando: Luis intenta cambiarlo a "Pendiente"
      const promise = transactionalService.updateStatus(id, "PENDING");

      // Entonces: ve el mensaje y no se toca nada
      await expect(promise).rejects.toThrow(BadRequestException);
      await expect(promise).rejects.toThrow("No se puede pasar de Entregado a Pendiente");
      expect(transactionalPool.query).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException when the order does not exist", async () => {
      transactionalPool.query.mockResolvedValueOnce({ rows: [] });
      await expect(transactionalService.updateStatus(id, "SHIPPED")).rejects.toThrow(
        NotFoundException,
      );
    });

    it("responds 409 when another admin changed the order meanwhile", async () => {
      // Dado: se leyó "Pendiente", pero otro admin lo canceló antes de guardar
      orderIs("PENDING");
      transactionalPool.query.mockResolvedValueOnce({ rowCount: 0 });

      // Cuando: Luis lo cambia a "Enviado"
      const promise = transactionalService.updateStatus(id, "SHIPPED");

      // Entonces: no pisa el estado nuevo y le pide recargar
      await expect(promise).rejects.toThrow(ConflictException);
      await expect(promise).rejects.toThrow("El pedido ha cambiado. Recarga la página");
    });
  });
});
