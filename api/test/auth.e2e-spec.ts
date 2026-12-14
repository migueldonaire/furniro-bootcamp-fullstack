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
      const response = await request(server).post("/api/v1/auth/login").send({
        email: " ana@mail.com ",
        password: SEED_USERS_KEY,
        captchaToken: "e2e-test-token",
      });

      // Then: she gets in and receives the session cookie (FUR-179)
      expect(response.status).toBe(201);
      expect(response.headers["set-cookie"]?.[0]).toMatch(/^access_token=/);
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
        const response = await request(server).post("/api/v1/auth/login").send({
          email: "ana@mail.com",
          password: "wrong-password",
          captchaToken: "e2e-test-token",
        });
        statuses.push(response.status);
      }

      // Then: the first 5 get 401 and the sixth one gets 429
      expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    });
  });
});

describe("FUR-202 Login protected against CSRF (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await closeApp(app);
  });

  it("Scenario: Login sent from a form of another website", async () => {
    // Given: another website has an HTML form with the email and password of a real account
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    // When: the form is sent to the login (a form does not send JSON, it sends "urlencoded")
    const response = await request(server)
      .post("/api/v1/auth/login")
      .type("form")
      .send({ email: "ana@mail.com", password: SEED_USERS_KEY, captchaToken: "e2e-test-token" });

    // Then: the API rejects it with 415 and does not start any session
    expect(response.status).toBe(415);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });
});

describe("FUR-179 Session in HttpOnly cookies (e2e)", () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];

  beforeAll(async () => {
    app = await createApp();
    server = app.getHttpServer() as Parameters<typeof request>[0];
  });

  afterAll(async () => {
    await closeApp(app);
  });

  it("login puts both tokens in HttpOnly cookies and none in the body", async () => {
    const login = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "lucia@mail.com", password: SEED_USERS_KEY, captchaToken: "e2e-test-token" });

    expect(login.status).toBe(201);
    expect(login.body).not.toHaveProperty("accessToken");
    expect(login.body).not.toHaveProperty("refreshToken");
    const cookies = login.headers["set-cookie"] as unknown as string[];
    expect(cookies).toEqual([
      expect.stringMatching(/^access_token=.+; Max-Age=300; Path=\/; .*HttpOnly; SameSite=Lax/),
      expect.stringMatching(
        /^refresh_token=.+; Max-Age=604800; Path=\/api\/v1\/auth; .*HttpOnly; SameSite=Lax/,
      ),
    ]);
  });

  it("refresh gives a new access token until the user logs out", async () => {
    // agent: like a browser, it keeps the cookies between requests
    const browser = request.agent(server);
    await browser
      .post("/api/v1/auth/login")
      .send({ email: "lucia@mail.com", password: SEED_USERS_KEY, captchaToken: "e2e-test-token" })
      .expect(201);
    await browser.get("/api/v1/auth/me").expect(200);

    const refreshed = await browser.post("/api/v1/auth/refresh").expect(200);
    expect(refreshed.headers["set-cookie"]?.[0]).toMatch(/^access_token=.+; Max-Age=300;/);

    await browser.post("/api/v1/auth/logout").expect(200);

    await browser.post("/api/v1/auth/refresh").expect(401);
    await browser.get("/api/v1/auth/me").expect(401);
  });

  it("refresh without a cookie or with an invented one answers 401", async () => {
    await request(server).post("/api/v1/auth/refresh").expect(401);
    await request(server)
      .post("/api/v1/auth/refresh")
      .set("Cookie", "refresh_token=invented")
      .expect(401);
  });
});
