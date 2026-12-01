import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";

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
    // Dado: Ana, clienta del seed, ha iniciado sesión
    const login = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "ana@mail.com", password: "Furniro123" });
    const { accessToken } = login.body as { accessToken: string };

    // Cuando: llama directamente a la API para cambiar el estado de su pedido
    const response = await request(server)
      .patch("/api/v1/admin/orders/f0000000-0000-4000-8000-000000000001/status")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ status: "SHIPPED" });

    // Entonces: recibe un error 403
    expect(accessToken).toBeDefined();
    expect(response.status).toBe(403);
  });
});
