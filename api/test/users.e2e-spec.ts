import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";

const LUIS_ID = "a0000000-0000-4000-8000-000000000001"; // ADMIN in database/seed.sql
const ANA_ID = "a0000000-0000-4000-8000-000000000002"; // CUSTOMER in database/seed.sql

// Needs the database running (docker compose up -d) and the API .env
describe("Listado de clientes (e2e)", () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let tokenFor: (userId: string) => string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
    // Signed the same way as auth.service.ts, so the tests need no password
    const jwt = app.get(JwtService, { strict: false });
    tokenFor = (userId) => jwt.sign({ sub: userId });
  });

  afterAll(async () => {
    await app.get(Pool).end();
    await app.close();
  });

  it("Escenario: No sale la contraseña", async () => {
    // Dado: Luis, administrador del seed, tiene un token válido

    // Cuando: abre el listado de usuarios
    const response = await request(server)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${tokenFor(LUIS_ID)}`);

    // Entonces: recibe las cuentas y ninguna trae la contraseña
    expect(response.status).toBe(200);
    expect((response.body as { items: unknown[] }).items.length).toBeGreaterThan(0);
    expect(response.text).not.toContain("passwordHash");
    expect(response.text).not.toContain("password_hash");
    expect(response.text).not.toContain("$argon2");
  });

  it("Escenario: Una clienta no puede", async () => {
    // Dado: Ana, clienta del seed, tiene un token válido

    // Cuando: llama directamente a la API del listado de usuarios
    const response = await request(server)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${tokenFor(ANA_ID)}`);

    // Entonces: recibe un error 403
    expect(response.status).toBe(403);
  });

  it("Escenario: Una clienta no puede ver la ficha de otro usuario", async () => {
    // Dado: Ana, clienta del seed, tiene un token válido

    // Cuando: pide directamente a la API la ficha de Luis
    const response = await request(server)
      .get(`/api/v1/admin/users/${LUIS_ID}`)
      .set("Authorization", `Bearer ${tokenFor(ANA_ID)}`);

    // Entonces: recibe un error 403
    expect(response.status).toBe(403);
  });

  it("Escenario: Ver la ficha (API real)", async () => {
    // Dado: en el seed Ana tiene 7 pedidos

    // Cuando: Luis pide la ficha de Ana
    const response = await request(server)
      .get(`/api/v1/admin/users/${ANA_ID}`)
      .set("Authorization", `Bearer ${tokenFor(LUIS_ID)}`);

    // Entonces: recibe sus datos y sus pedidos, sin la contraseña
    const user = response.body as { email: string; ordersCount: number; orders: unknown[] };
    expect(response.status).toBe(200);
    expect(user.email).toBe("ana@mail.com");
    expect(user.ordersCount).toBe(7);
    expect(user.orders).toHaveLength(7);
    expect(response.text).not.toContain("password");
    expect(response.text).not.toContain("$argon2");
  });

  it("A customer cannot deactivate another user", async () => {
    const response = await request(server)
      .patch(`/api/v1/admin/users/${LUIS_ID}/status`)
      .set("Authorization", `Bearer ${tokenFor(ANA_ID)}`)
      .send({ status: "INACTIVE" });

    expect(response.status).toBe(403);
  });

  it("answers 400 when the id is not a UUID", async () => {
    const response = await request(server)
      .get("/api/v1/admin/users/abc")
      .set("Authorization", `Bearer ${tokenFor(LUIS_ID)}`);

    expect(response.status).toBe(400);
  });
});
