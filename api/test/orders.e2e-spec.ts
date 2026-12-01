import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";

const ANA_ID = "a0000000-0000-4000-8000-000000000002"; // CUSTOMER in database/seed.sql

// Needs the database running (docker compose up -d) and the API .env
describe("Cambiar estado del pedido (e2e)", () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
  });

  afterAll(async () => {
    await app.get(Pool).end();
    await app.close();
  });

  it("Escenario: Una clienta no puede", async () => {
    // Dado: Ana, clienta del seed, tiene un token válido
    // (signed the same way as auth.service.ts, so the test needs no password)
    const accessToken = app.get(JwtService, { strict: false }).sign({ sub: ANA_ID });

    // Cuando: llama directamente a la API para cambiar el estado de su pedido
    const response = await request(server)
      .patch("/api/v1/admin/orders/f0000000-0000-4000-8000-000000000001/status")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ status: "SHIPPED" });

    // Entonces: recibe un error 403
    expect(response.status).toBe(403);
  });
});
