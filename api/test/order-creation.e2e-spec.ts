import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Pool } from "pg";
import { AdminOrdersService } from "../src/orders/admin-orders.service";
import { OrdersService } from "../src/orders/orders.service";

describe("Order creation with PostgreSQL", () => {
  const schema = `order_test_${randomUUID().replaceAll("-", "")}`;
  const address = {
    fullName: "Ana López",
    phone: "611223344",
    street: "Calle Colón 10",
    city: "Valencia",
    postalCode: "46004",
    country: "ES",
  };
  let pool: Pool;
  let anaId: string;
  let categoryId: string;

  beforeAll(async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required for PostgreSQL tests");

    pool = new Pool({ connectionString, options: `-c search_path=${schema}` });
    await pool.query(`CREATE SCHEMA ${schema}`);

    // Load only the table and index definitions, leaving the shared schema untouched.
    const sql = await readFile(resolve(__dirname, "../../database/schema.sql"), "utf8");
    const tablesStart = sql.indexOf("CREATE TABLE users (");
    if (tablesStart < 0) throw new Error("Could not locate the table definitions");
    await pool.query(sql.slice(tablesStart));

    anaId = randomUUID();
    categoryId = randomUUID();
    await pool.query(
      `INSERT INTO users (id, name, last_name, email, password_hash, phone, status)
       VALUES ($1, 'Ana', 'López', 'ana@example.test', 'unused', '611223344', 'ACTIVE')`,
      [anaId],
    );
    await pool.query("INSERT INTO categories (id, name) VALUES ($1, 'Sillas')", [categoryId]);
  });

  afterAll(async () => {
    if (!pool) return;
    try {
      await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    } finally {
      await pool.end();
    }
  });

  async function addChair(name: string, sku: string) {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO products (id, category_id, name, sku, base_price, tax_rate, stock)
       VALUES ($1, $2, $3, $4, 100, 21, 5)`,
      [id, categoryId, name, sku],
    );
    return id;
  }

  it("commits the order and keeps the original price after the catalog changes", async () => {
    const productId = await addChair("Silla Nora", "NORA");
    const order = await new OrdersService(pool).createOrder(anaId, {
      items: [{ productId, quantity: 2 }],
      address,
    });

    expect(order).toMatchObject({ status: "PENDING", total: "250.00" });
    const stock = await pool.query<{ stock: number }>("SELECT stock FROM products WHERE id = $1", [
      productId,
    ]);
    expect(stock.rows).toEqual([{ stock: 3 }]);

    await pool.query("UPDATE products SET base_price = 150 WHERE id = $1", [productId]);

    const detail = await new AdminOrdersService(pool).findOne(order.id);
    expect(detail).toMatchObject({ shippingCost: 8, total: 250, address });
    expect(detail.lines).toMatchObject([
      { productName: "Silla Nora", sku: "NORA", quantity: 2, unitPrice: 100, taxRate: 21 },
    ]);
  });

  it("rolls back the order, address, lines and stock when writing the second line fails", async () => {
    const first = await addChair("First chair", "FIRST");
    const second = await addChair("Second chair", "SECOND");
    const countsSql = `SELECT (SELECT count(*)::int FROM orders) AS orders,
                              (SELECT count(*)::int FROM order_addresses) AS addresses,
                              (SELECT count(*)::int FROM order_lines) AS lines`;
    const before = await pool.query(countsSql);

    // Force a real database error after the first line and its stock change.
    await pool.query(
      "ALTER TABLE order_lines ADD CONSTRAINT reject_second_line CHECK (sku <> 'SECOND')",
    );
    await expect(
      new OrdersService(pool).createOrder(anaId, {
        items: [
          { productId: first, quantity: 2 },
          { productId: second, quantity: 1 },
        ],
        address,
      }),
    ).rejects.toMatchObject({ code: "23514", constraint: "reject_second_line" });

    const after = await pool.query(countsSql);
    expect(after.rows).toEqual(before.rows);
    const stock = await pool.query<{ stock: number }>(
      "SELECT stock FROM products WHERE id = ANY($1::uuid[])",
      [[first, second]],
    );
    expect(stock.rows).toEqual([{ stock: 5 }, { stock: 5 }]);
  });
});
