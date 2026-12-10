import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";
import type { Product } from "../src/products/product";

// Needs the database running (docker compose up -d) and the API .env
describe("Catalog (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.get(Pool).end();
    await app.close();
  });

  it("Scenario: Inactive products are not shown", async () => {
    // Given: in seed.sql "Lámpara Syltherine" is INACTIVE
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // When: a visitor (no token) requests the products
    const response = await request(server).get("/api/v1/products");

    // Then: the response has products, but not the inactive lamp
    expect(response.status).toBe(200);
    const body = response.body as { products: Product[]; total: number };
    const titles = body.products.map((product) => product.title);
    expect(titles.length).toBeGreaterThan(0);
    expect(titles).not.toContain("Lámpara Syltherine");
  });

  it.each(["page=0", "page=abc", "sort=xyz"])(
    "Scenario: Invalid parameters (%s)",
    async (param) => {
      // Given: a request with an invalid value in the URL
      const server = app.getHttpServer() as Parameters<typeof request>[0];

      // When: GET /api/v1/products is requested with that value
      const response = await request(server).get(`/api/v1/products?${param}`);

      // Then: the API answers 400 Bad Request
      expect(response.status).toBe(400);
    },
  );

  it("Scenario: Inactive product", async () => {
    // Dado
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const lampId = "d0000000-0000-4000-8000-000000000015";

    // Cuando
    const response = await request(server).get(`/api/v1/products/${lampId}`);

    // Entonces
    expect(response.status).toBe(404);
  });

  it("Scenario: Id that is not a UUID", async () => {
    // Dado
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // Cuando
    const response = await request(server).get("/api/v1/products/abc");

    // Entonces
    expect(response.status).toBe(400);
  });

  it.each([
    ["nor", "Silla Nora"],
    ["SOFA", "Sofá Asgaard"],
  ])("Scenario: Search «%s» finds «%s»", async (search, title) => {
    // Dado
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // Cuando
    const response = await request(server).get(`/api/v1/products?search=${search}`);

    // Entonces
    expect(response.status).toBe(200);
    const body = response.body as { products: Product[]; total: number };
    expect(body.products.map((product) => product.title)).toContain(title);
  });

  it("Scenario: Inactive products are not found", async () => {
    // Dado
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // Cuando
    const response = await request(server).get("/api/v1/products?search=syltherine");

    // Entonces
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ products: [], total: 0 });
  });

  it("Scenario: Search with no results", async () => {
    // Dado
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // Cuando
    const response = await request(server).get("/api/v1/products").query({ search: "frigorífico" });

    // Entonces
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ products: [], total: 0 });
  });
});
