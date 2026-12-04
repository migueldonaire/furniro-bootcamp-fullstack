import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Pool } from "pg";
import { ORDER_TOTAL_SQL } from "../orders/order-total";
import { AdminUsersService } from "./admin-users.service";

const anaRow = {
  id: "a0000000-0000-4000-8000-000000000002",
  name: "Ana",
  last_name: "López",
  email: "ana@mail.com",
  phone: "611223344",
  role: "CUSTOMER",
  status: "ACTIVE",
  created_at: new Date("2026-10-03T09:00:00Z"),
  orders_count: 2,
  total_spent: "664.56",
};

const diegoRow = {
  id: "a0000000-0000-4000-8000-000000000011",
  name: "Diego",
  last_name: "Torres",
  email: "diego@mail.com",
  phone: "600223344",
  role: "CUSTOMER",
  status: "PENDING",
  created_at: new Date("2026-10-21T09:00:00Z"),
  orders_count: 0,
  total_spent: "0",
};

describe("AdminUsersService", () => {
  const fakePool = { query: jest.fn() };
  const service = new AdminUsersService(fakePool as unknown as Pool);

  // The list does two queries: first the COUNT, then the rows of the page
  function mockPage(rows: unknown[], total = rows.length) {
    fakePool.query.mockResolvedValueOnce({ rows: [{ total }] }).mockResolvedValueOnce({ rows });
  }

  function rowsQuery() {
    return fakePool.query.mock.calls[1] as [string, unknown[]];
  }

  beforeEach(() => {
    fakePool.query.mockReset();
  });

  it("See the customers", async () => {
    // Dado: la base de datos tiene a Ana y a Diego
    mockPage([anaRow, diegoRow]);

    // Cuando: Luis abre el listado sin filtros
    const result = await service.findAll();

    // Entonces: ve todas las cuentas con nombre, email, teléfono, rol, estado y fecha de alta
    expect(result.items).toEqual([
      {
        id: anaRow.id,
        name: "Ana",
        lastName: "López",
        email: "ana@mail.com",
        phone: "611223344",
        role: "CUSTOMER",
        status: "ACTIVE",
        createdAt: anaRow.created_at,
        ordersCount: 2,
        totalSpent: 664.56,
      },
      {
        id: diegoRow.id,
        name: "Diego",
        lastName: "Torres",
        email: "diego@mail.com",
        phone: "600223344",
        role: "CUSTOMER",
        status: "PENDING",
        createdAt: diegoRow.created_at,
        ordersCount: 0,
        totalSpent: 0,
      },
    ]);
    expect(result).toMatchObject({ total: 2, page: 1, limit: 20, totalPages: 1 });
    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.not.stringContaining("WHERE"), []);
    expect(rowsQuery()[1]).toEqual([20, 0]);
  });

  it("counts every order but leaves the cancelled ones out of the total spent", async () => {
    mockPage([anaRow]);

    await service.findAll();

    const [sql] = rowsQuery();
    expect(sql).toContain("AS orders_count");
    expect(sql).toContain("AS total_spent");
    expect(sql).toContain("<> 'CANCELLED'");
    expect(sql).toContain(ORDER_TOTAL_SQL);
  });

  it("Filter by status", async () => {
    // Dado: Diego es la única cuenta pendiente
    mockPage([diegoRow]);

    // Cuando: Luis filtra por "Pendientes"
    await service.findAll("PENDING");

    // Entonces: se cuentan y se piden solo las cuentas PENDING
    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.stringContaining("status = $1"), [
      "PENDING",
    ]);
    expect(rowsQuery()[1]).toEqual(["PENDING", 20, 0]);
  });

  it("Search by name or email", async () => {
    // Dado: Ana es la única que encaja con "ana@"
    mockPage([anaRow]);

    // Cuando: Luis busca "ana@"
    await service.findAll(undefined, "ana@");

    // Entonces: se busca en el nombre completo y en el email, sin distinguir mayúsculas
    const [sql, params] = rowsQuery();
    expect(sql).toContain("last_name ILIKE $1");
    expect(sql).toContain("email ILIKE $1");
    expect(params).toEqual(["%ana@%", 20, 0]);
  });

  it("combines the status filter and the search", async () => {
    mockPage([diegoRow]);

    await service.findAll("PENDING", "diego");

    expect(rowsQuery()[1]).toEqual(["PENDING", "%diego%", 20, 0]);
  });

  it("searches % and _ as plain text, not as wildcards", async () => {
    mockPage([]);

    await service.findAll(undefined, "50%_");

    expect(fakePool.query).toHaveBeenNthCalledWith(1, expect.any(String), [String.raw`%50\%\_%`]);
  });

  it("applies page and limit and calculates totalPages", async () => {
    mockPage([anaRow], 45);

    const result = await service.findAll(undefined, undefined, 3, 20);

    expect(rowsQuery()[1]).toEqual([20, 40]);
    expect(result).toMatchObject({ total: 45, page: 3, limit: 20, totalPages: 3 });
  });

  it("The password is not shown", async () => {
    // Dado: aunque la fila trajera el hash, no debe salir
    mockPage([{ ...anaRow, password_hash: "$argon2id$fake" }]);

    // Cuando: Luis abre el listado
    const { items } = await service.findAll();

    // Entonces: ninguna consulta pide la contraseña y la respuesta no la incluye
    for (const [sql] of fakePool.query.mock.calls as [string][]) {
      expect(sql).not.toContain("password_hash");
      expect(sql).not.toMatch(/SELECT\s+\*/);
    }
    expect(items[0]).not.toHaveProperty("passwordHash");
    expect(items[0]).not.toHaveProperty("password_hash");
  });

  describe("findOne", () => {
    const javierId = "a0000000-0000-4000-8000-000000000005";

    const anaDetailRow = {
      id: anaRow.id,
      name: "Ana",
      last_name: "López",
      email: "ana@mail.com",
      phone: "611223344",
      role: "CUSTOMER",
      status: "ACTIVE",
      created_at: anaRow.created_at,
      street: "Calle Colón 12, 3º",
      city: "Valencia",
      province: "Valencia",
      postal_code: "46001",
      country: "ES",
    };

    const pedroDetailRow = {
      ...anaDetailRow,
      id: "a0000000-0000-4000-8000-000000000003",
      name: "Pedro",
      last_name: "García",
      email: "pedro@mail.com",
      street: null,
      city: null,
      province: null,
      postal_code: null,
      country: null,
    };

    const pendingOrderRow = {
      id: "f0000000-0000-4000-8000-000000000002",
      order_date: new Date("2026-11-15T10:05:00Z"),
      status: "PENDING",
      products_count: 3,
      total: "269.36",
    };

    const deliveredOrderRow = {
      id: "f0000000-0000-4000-8000-000000000001",
      order_date: new Date("2026-11-02T17:30:00Z"),
      status: "DELIVERED",
      products_count: 2,
      total: "395.20",
    };

    function answers(userRows: unknown[], orderRows: unknown[] = []) {
      fakePool.query
        .mockResolvedValueOnce({ rows: userRows })
        .mockResolvedValueOnce({ rows: orderRows });
    }

    it("See the customer detail", async () => {
      // Dado: Ana tiene dirección habitual y 2 pedidos (395,20 € y 269,36 €)
      answers([anaDetailRow], [pendingOrderRow, deliveredOrderRow]);

      // Cuando: Luis abre la ficha de Ana
      const user = await service.findOne(anaRow.id);

      // Entonces: sus datos, su dirección, sus 2 pedidos, el nº de pedidos y el total gastado
      expect(user).toEqual({
        id: anaRow.id,
        name: "Ana",
        lastName: "López",
        email: "ana@mail.com",
        phone: "611223344",
        role: "CUSTOMER",
        status: "ACTIVE",
        createdAt: anaRow.created_at,
        address: {
          street: "Calle Colón 12, 3º",
          city: "Valencia",
          province: "Valencia",
          postalCode: "46001",
          country: "ES",
        },
        orders: [
          {
            id: pendingOrderRow.id,
            orderDate: pendingOrderRow.order_date,
            status: "PENDING",
            productsCount: 3,
            total: 269.36,
          },
          {
            id: deliveredOrderRow.id,
            orderDate: deliveredOrderRow.order_date,
            status: "DELIVERED",
            productsCount: 2,
            total: 395.2,
          },
        ],
        ordersCount: 2,
        totalSpent: 664.56,
      });
      expect(fakePool.query).toHaveBeenNthCalledWith(2, expect.stringContaining("ORDER BY"), [
        anaRow.id,
      ]);
    });

    it("Customer without orders", async () => {
      // Dado: Pedro no tiene pedidos ni dirección habitual
      answers([pedroDetailRow]);

      // Cuando: Luis abre la ficha de Pedro
      const user = await service.findOne(pedroDetailRow.id);

      // Entonces: ni dirección, ni pedidos, ni gasto
      expect(user.address).toBeNull();
      expect(user.orders).toEqual([]);
      expect(user.ordersCount).toBe(0);
      expect(user.totalSpent).toBe(0);
    });

    it("A cancelled order does not count as spent", async () => {
      // Dado: el único pedido de Javier está cancelado
      const javierDetailRow = { ...anaDetailRow, id: javierId, name: "Javier", last_name: "Ruiz" };
      answers([javierDetailRow], [{ ...deliveredOrderRow, status: "CANCELLED", total: "1084.90" }]);

      // Cuando: Luis abre su ficha
      const user = await service.findOne(javierId);

      // Entonces: cuenta como pedido, pero no como gasto
      expect(user.ordersCount).toBe(1);
      expect(user.totalSpent).toBe(0);
      expect(user.orders[0].status).toBe("CANCELLED");
    });

    it("User that does not exist", async () => {
      // Dado: no hay ninguna cuenta con ese id
      fakePool.query.mockResolvedValueOnce({ rows: [] });

      // Cuando: Luis abre su ficha
      const promise = service.findOne("00000000-0000-4000-8000-000000000000");

      // Entonces: 404 «Usuario no encontrado», sin buscar pedidos
      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow("Usuario no encontrado");
      expect(fakePool.query).toHaveBeenCalledTimes(1);
    });

    it("calculates each order total with the shared order total rule", async () => {
      answers([anaDetailRow], [deliveredOrderRow]);

      await service.findOne(anaRow.id);

      expect(fakePool.query).toHaveBeenNthCalledWith(2, expect.stringContaining(ORDER_TOTAL_SQL), [
        anaRow.id,
      ]);
    });

    it("never asks the database for the password", async () => {
      answers([anaDetailRow], [deliveredOrderRow]);

      await service.findOne(anaRow.id);

      for (const [sql] of fakePool.query.mock.calls as [string][]) {
        expect(sql).not.toContain("password_hash");
      }
    });
  });

  describe("updateStatus", () => {
    const LUIS_ID = "a0000000-0000-4000-8000-000000000001";
    const PABLO_ID = "a0000000-0000-4000-8000-000000000009";

    it("Deactivate a customer", async () => {
      fakePool.query.mockResolvedValueOnce({ rowCount: 1 });

      const result = await service.updateStatus(anaRow.id, "INACTIVE", LUIS_ID);

      expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE users"), [
        "INACTIVE",
        anaRow.id,
      ]);
      expect(result).toEqual({ id: anaRow.id, status: "INACTIVE" });
    });

    it("Activate a pending account", async () => {
      fakePool.query.mockResolvedValueOnce({ rowCount: 1 });

      const result = await service.updateStatus(diegoRow.id, "ACTIVE", LUIS_ID);

      expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE users"), [
        "ACTIVE",
        diegoRow.id,
      ]);
      expect(result).toEqual({ id: diegoRow.id, status: "ACTIVE" });
    });

    it("Reactivate a customer", async () => {
      fakePool.query.mockResolvedValueOnce({ rowCount: 1 });

      const result = await service.updateStatus(PABLO_ID, "ACTIVE", LUIS_ID);

      expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE users"), [
        "ACTIVE",
        PABLO_ID,
      ]);
      expect(result).toEqual({ id: PABLO_ID, status: "ACTIVE" });
    });

    it("An admin cannot deactivate their own account", async () => {
      const promise = service.updateStatus(LUIS_ID, "INACTIVE", LUIS_ID);

      await expect(promise).rejects.toThrow(BadRequestException);
      await expect(promise).rejects.toThrow("No puedes desactivar tu propia cuenta");
      expect(fakePool.query).not.toHaveBeenCalled();
    });

    it("answers 404 when the user does not exist", async () => {
      fakePool.query.mockResolvedValueOnce({ rowCount: 0 });

      const promise = service.updateStatus(
        "00000000-0000-4000-8000-000000000000",
        "ACTIVE",
        LUIS_ID,
      );

      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow("Usuario no encontrado");
    });
  });
});
