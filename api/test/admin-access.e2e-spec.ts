import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";

// Needs the database running (docker compose up -d) and a .env file.
const SEED_USERS_KEY = "Furniro123"; // public password of the seed users (README)
const ANY_ID = "00000000-0000-4000-8000-000000000000";

// The 12 routes of the backoffice. All of them must ask for the ADMIN role in the API.
const ADMIN_ROUTES: ["get" | "post" | "patch" | "delete", string][] = [
  ["get", "/api/v1/admin/products"],
  ["post", "/api/v1/admin/products"],
  ["get", `/api/v1/admin/products/${ANY_ID}`],
  ["patch", `/api/v1/admin/products/${ANY_ID}`],
  ["delete", `/api/v1/admin/products/${ANY_ID}`],
  ["get", "/api/v1/admin/orders"],
  ["get", "/api/v1/admin/orders/counts"],
  ["get", `/api/v1/admin/orders/${ANY_ID}`],
  ["patch", `/api/v1/admin/orders/${ANY_ID}/status`],
  ["get", "/api/v1/admin/users"],
  ["get", `/api/v1/admin/users/${ANY_ID}`],
  ["patch", `/api/v1/admin/users/${ANY_ID}/status`],
];

describe("FUR-179 A customer cannot use the admin routes (e2e)", () => {
  let app: INestApplication;
  let customer: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    // agent: keeps the session cookies of Ana (CUSTOMER), like a browser
    customer = request.agent(app.getHttpServer() as Parameters<typeof request>[0]);
    await customer
      .post("/api/v1/auth/login")
      .send({ email: "ana@mail.com", password: SEED_USERS_KEY, captchaToken: "e2e-test-token" })
      .expect(201);
  });

  afterAll(async () => {
    await app.get(Pool).end();
    await app.close();
  });

  it.each(ADMIN_ROUTES)("%s %s answers 403 to a customer", async (method, url) => {
    await customer[method](url).send({}).expect(403);
  });
});
