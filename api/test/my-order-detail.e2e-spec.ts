import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { OrdersController } from "../src/orders/orders.controller";
import { OrdersService } from "../src/orders/orders.service";
import { UsersService } from "../src/users/users.service";

describe("GET /api/v1/orders/mine/:id", () => {
  const schema = `order_detail_test_${randomUUID().replaceAll("-", "")}`;
  const anaId = randomUUID();
  const luciaId = randomUUID();
  const productId = randomUUID();
  const address = {
    fullName: "Ana López",
    phone: "611223344",
    street: "Calle Colón 10",
    city: "Valencia",
    province: "Valencia",
    postalCode: "46004",
    country: "ES",
  };
  const chairLine = {
    productName: "Silla Nora",
    sku: "NORA",
    quantity: 2,
    unitPrice: 100,
    taxRate: 21,
    imageUrl: "https://example.test/silla-nora.jpg",
  };
  let pool: Pool;
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let anaOrderId: string;
  let luciaOrderId: string;
  let anaToken: string;

  beforeAll(async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required for PostgreSQL tests");

    pool = new Pool({ connectionString, options: `-c search_path=${schema}` });
    await pool.query(`CREATE SCHEMA ${schema}`);
    const sql = await readFile(resolve(__dirname, "../../database/schema.sql"), "utf8");
    const tablesStart = sql.indexOf("CREATE TABLE users (");
    if (tablesStart < 0) throw new Error("Could not locate the table definitions");
    await pool.query(sql.slice(tablesStart));

    await pool.query(
      `INSERT INTO users (id, name, last_name, email, password_hash, phone, status)
       VALUES ($1, 'Ana', 'López', 'ana@example.test', 'unused', '611223344', 'ACTIVE'),
              ($2, 'Lucía', 'García', 'lucia@example.test', 'unused', '622334455', 'ACTIVE')`,
      [anaId, luciaId],
    );
    const categoryId = randomUUID();
    await pool.query("INSERT INTO categories (id, name) VALUES ($1, 'Sillas')", [categoryId]);
    await pool.query(
      `INSERT INTO products (id, category_id, name, sku, base_price, tax_rate, stock)
       VALUES ($1, $2, 'Silla Nora', 'NORA', 100, 21, 5)`,
      [productId, categoryId],
    );

    await pool.query(
      `INSERT INTO product_images (product_id, url, sort_order, is_primary)
       VALUES ($1, $2, 0, true), ($1, 'https://example.test/alternate.jpg', 1, false)`,
      [productId, chairLine.imageUrl],
    );

    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: "order-detail-test-secret" })],
      controllers: [OrdersController],
      providers: [OrdersService, UsersService, { provide: Pool, useValue: pool }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
    anaToken = moduleRef.get(JwtService).sign({ sub: anaId });

    const orders = moduleRef.get(OrdersService);
    const items = [{ productId, quantity: 2 }];
    anaOrderId = (await orders.createOrder(anaId, { address, items })).id;
    luciaOrderId = (
      await orders.createOrder(luciaId, {
        items,
        address: { ...address, fullName: "Lucía García" },
      })
    ).id;
  }, 15_000);

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      if (pool) {
        try {
          await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
        } finally {
          await pool.end();
        }
      }
    }
  });

  function getAsAna(orderId: string) {
    return request(server)
      .get(`/api/v1/orders/mine/${orderId}`)
      .set("Authorization", `Bearer ${anaToken}`);
  }

  it("returns Ana's order, delivery address and price breakdown", async () => {
    const response = await getAsAna(anaOrderId).expect(200);

    expect(response.body).toMatchObject({
      id: anaOrderId,
      status: "PENDING",
      currency: "EUR",
      customer: { fullName: "Ana López", email: "ana@example.test", phone: "611223344" },
      address,
      lines: [chairLine],
      subtotal: 200,
      vat: 42,
      shippingCost: 8,
      total: 250,
    });
  });

  it("returns the same 404 for another customer's order and a missing order", async () => {
    const foreign = await getAsAna(luciaOrderId).expect(404);
    const missing = await getAsAna(randomUUID()).expect(404);

    expect(foreign.body).toEqual({
      statusCode: 404,
      message: "Pedido no encontrado",
      error: "Not Found",
    });
    expect(missing.body).toEqual(foreign.body);
  });

  it("rejects visitors without a token and invalid order IDs", async () => {
    await request(server).get(`/api/v1/orders/mine/${anaOrderId}`).expect(401);
    await getAsAna("invalid-id").expect(400);
  });

  it("keeps the original line and total after the product is changed and deactivated", async () => {
    await pool.query(
      "UPDATE products SET name = 'Renamed chair', base_price = 150, status = 'INACTIVE' WHERE id = $1",
      [productId],
    );

    const response = await getAsAna(anaOrderId).expect(200);

    expect(response.body).toMatchObject({ lines: [chairLine], total: 250 });
  });
});
