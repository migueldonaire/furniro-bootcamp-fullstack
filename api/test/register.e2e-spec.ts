import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { configureApp } from "../src/app.config";
import { AppModule } from "../src/app.module";
import { RecaptchaService } from "../src/auth/recaptcha.service";

describe("Característica: Registrarse en la tienda", () => {
  let app: INestApplication;
  let pool: Pool;
  let server: Parameters<typeof request>[0];

  const uniqueEmail = (label: string) => `e2e-register-${label}-${Date.now()}@mail.com`;
  const validBody = (overrides: Record<string, unknown> = {}) => ({
    name: "Ana",
    lastName: "López",
    email: uniqueEmail("ok"),
    phone: "611223344",
    password: "Secreta123",
    recaptchaToken: "test-token",
    ...overrides,
  });
  const countUsers = async (email: string) =>
    (
      await pool.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM users WHERE lower(email) = lower($1)",
        [email],
      )
    ).rows[0].n;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      // In the tests we don't call Google: the CAPTCHA is always valid
      .overrideProvider(RecaptchaService)
      .useValue({ verify: () => Promise.resolve(true) })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    pool = app.get(Pool);
    server = app.getHttpServer() as Parameters<typeof request>[0];
  });

  afterAll(async () => {
    await pool.query("DELETE FROM users WHERE email LIKE 'e2e-register-%'");
    await pool.end();
    await app.close();
  });

  it("Escenario: Registro correcto (aunque pida rol ADMIN, y sin guardar la contraseña tal cual)", async () => {
    const body = validBody({ role: "ADMIN" });

    const response = await request(server).post("/api/v1/auth/register").send(body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: "Te hemos enviado un email para confirmar tu cuenta",
    });

    const { rows } = await pool.query<{
      id: string;
      role: string;
      status: string;
      password_hash: string;
    }>("SELECT id, role, status, password_hash FROM users WHERE email = $1", [body.email]);
    expect(rows[0].status).toBe("PENDING");
    expect(rows[0].role).toBe("CUSTOMER");
    expect(rows[0].password_hash).not.toBe("Secreta123");
    expect(rows[0].password_hash.startsWith("$argon2")).toBe(true);

    const tokens = await pool.query(
      `SELECT type, expires_at > now() + interval '23 hours' AS about_24h
   FROM user_tokens WHERE user_id = $1`,
      [rows[0].id],
    );
    expect(tokens.rows).toEqual([{ type: "VERIFY_EMAIL", about_24h: true }]);
  });

  it("Escenario: Email ya registrado (Ana@Mail.com existe en el seed)", async () => {
    const response = await request(server)
      .post("/api/v1/auth/register")
      .send(validBody({ email: "Ana@Mail.com" }));

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ message: "Ya existe una cuenta con este email" });
  });

  it("Escenario: Contraseña demasiado corta", async () => {
    const email = uniqueEmail("short");
    const response = await request(server)
      .post("/api/v1/auth/register")
      .send(validBody({ email, password: "1234567" }));

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(body.message).toContain("La contraseña debe tener al menos 8 caracteres");
    expect(await countUsers(email)).toBe(0);
  });

  it("Escenario: Falta el teléfono", async () => {
    const response = await request(server)
      .post("/api/v1/auth/register")
      .send({ ...validBody(), phone: undefined });

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(JSON.stringify(body.message)).toContain("El teléfono es obligatorio");
  });

  it("Escenario: Sin pasar el CAPTCHA", async () => {
    const email = uniqueEmail("nocaptcha");
    const response = await request(server)
      .post("/api/v1/auth/register")
      .send(validBody({ email, recaptchaToken: "" }));

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(JSON.stringify(body.message)).toContain("Confirma que no eres un robot");
    expect(await countUsers(email)).toBe(0);
  });
});
