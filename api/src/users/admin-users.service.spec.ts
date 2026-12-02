import { Pool } from "pg";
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
};

describe("AdminUsersService", () => {
  const fakePool = { query: jest.fn() };
  const service = new AdminUsersService(fakePool as unknown as Pool);

  beforeEach(() => {
    fakePool.query.mockReset();
  });

  it("Ver los clientes", async () => {
    // Dado: la base de datos tiene a Ana y a Diego
    fakePool.query.mockResolvedValueOnce({ rows: [anaRow, diegoRow] });

    // Cuando: Luis abre el listado sin filtros
    const users = await service.findAll();

    // Entonces: ve todas las cuentas con nombre, email, teléfono, rol, estado y fecha de alta
    expect(users).toEqual([
      {
        id: anaRow.id,
        name: "Ana",
        lastName: "López",
        email: "ana@mail.com",
        phone: "611223344",
        role: "CUSTOMER",
        status: "ACTIVE",
        createdAt: anaRow.created_at,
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
      },
    ]);
    expect(fakePool.query).toHaveBeenCalledWith(expect.not.stringContaining("WHERE"), []);
  });

  it("Filtrar por estado", async () => {
    // Dado: Diego es la única cuenta pendiente
    fakePool.query.mockResolvedValueOnce({ rows: [diegoRow] });

    // Cuando: Luis filtra por "Pendientes"
    await service.findAll("PENDING");

    // Entonces: se piden solo las cuentas PENDING
    expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("status = $1"), [
      "PENDING",
    ]);
  });

  it("Buscar por nombre o email", async () => {
    // Dado: Ana es la única que encaja con "ana@"
    fakePool.query.mockResolvedValueOnce({ rows: [anaRow] });

    // Cuando: Luis busca "ana@"
    await service.findAll(undefined, "ana@");

    // Entonces: se busca en el nombre completo y en el email, sin distinguir mayúsculas
    const [sql, params] = fakePool.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("last_name ILIKE $1");
    expect(sql).toContain("email ILIKE $1");
    expect(params).toEqual(["%ana@%"]);
  });

  it("combines the status filter and the search", async () => {
    fakePool.query.mockResolvedValueOnce({ rows: [diegoRow] });

    await service.findAll("PENDING", "diego");

    expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("status = $1"), [
      "PENDING",
      "%diego%",
    ]);
  });

  it("searches % and _ as plain text, not as wildcards", async () => {
    fakePool.query.mockResolvedValueOnce({ rows: [] });

    await service.findAll(undefined, "50%_");

    expect(fakePool.query).toHaveBeenCalledWith(expect.any(String), [String.raw`%50\%\_%`]);
  });

  it("No sale la contraseña", async () => {
    // Dado: aunque la fila trajera el hash, no debe salir
    fakePool.query.mockResolvedValueOnce({
      rows: [{ ...anaRow, password_hash: "$argon2id$fake" }],
    });

    // Cuando: Luis abre el listado
    const users = await service.findAll();

    // Entonces: la consulta no pide la contraseña y la respuesta no la incluye
    expect(fakePool.query).toHaveBeenCalledWith(expect.not.stringContaining("password_hash"), []);
    expect(fakePool.query).toHaveBeenCalledWith(expect.not.stringContaining("*"), []);
    expect(users[0]).not.toHaveProperty("passwordHash");
    expect(users[0]).not.toHaveProperty("password_hash");
  });
});
