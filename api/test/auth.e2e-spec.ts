import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";

// Needs the database running (docker compose up -d) and a .env file.
// SEED_USERS_KEY is the password that all the seed users share:
// it is public (README) and only exists in the test data, it is not a secret.
const SEED_USERS_KEY = "Furniro123";

// Each describe creates its own app, so the login attempt counters do not mix
async function createApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

async function closeApp(app: INestApplication) {
  await app.get(Pool).end();
  await app.close();
}

describe("FUR-120 Shop login (e2e)", () => {
  describe("Email with spaces", () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp();
    });

    afterAll(async () => {
      await closeApp(app);
    });

    it("Scenario: Email with spaces", async () => {
      // Given: Ana exists in the seed and writes her email with spaces around it
      const server = app.getHttpServer() as Parameters<typeof request>[0];

      // When: she logs in with her password
      const response = await request(server)
        .post("/api/v1/auth/login")
        .send({ email: " ana@mail.com ", password: SEED_USERS_KEY });

      // Then: she gets in and receives a token
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("accessToken");
    });
  });

  describe("Too many attempts", () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp();
    });

    afterAll(async () => {
      await closeApp(app);
    });

    it("Scenario: Too many attempts", async () => {
      // Given: someone tries to log in with a wrong password
      const server = app.getHttpServer() as Parameters<typeof request>[0];
      const statuses: number[] = [];

      // When: they fail 6 times in a row in less than a minute
      for (let attempt = 1; attempt <= 6; attempt++) {
        const response = await request(server)
          .post("/api/v1/auth/login")
          .send({ email: "ana@mail.com", password: "wrong-password" });
        statuses.push(response.status);
      }

      // Then: the first 5 get 401 and the sixth one gets 429
      expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    });
  });
});
