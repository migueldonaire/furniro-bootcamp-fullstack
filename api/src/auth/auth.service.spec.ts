/// <reference types="jest" />
import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { verify } from "argon2";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { MailService } from "../mail/mail.service";
import { UsersService, UserWithPassword } from "../users/users.service";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./register.dto";

jest.mock("argon2", () => ({
  verify: jest.fn(),
  hash: jest.fn().mockResolvedValue("hashed"),
}));

const fakeUsersService = { findByEmail: jest.fn(), createPendingCustomer: jest.fn() };
const fakeJwtService = { sign: jest.fn() };
const fakeClient = { query: jest.fn(), release: jest.fn() };
const fakePool = { connect: jest.fn(), query: jest.fn() };
const fakeMailService = { sendVerifyEmail: jest.fn() };
const fakeRecaptchaService = { verify: jest.fn() };

const authService = new AuthService(
  fakeUsersService as unknown as UsersService,
  fakeJwtService as unknown as JwtService,
  fakePool as unknown as Pool,
  fakeMailService as unknown as MailService,
  fakeRecaptchaService,
);

describe("Iniciar sesión en la tienda", () => {
  function fakeUser(overrides: Partial<UserWithPassword> = {}): UserWithPassword {
    return {
      id: "u1",
      name: "Ana",
      lastName: "García",
      email: "ana@mail.com",
      passwordHash: "$argon2id$hash",
      role: "CUSTOMER",
      status: "ACTIVE",
      ...overrides,
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    fakeJwtService.sign.mockReturnValue("fake-token");
    fakeRecaptchaService.verify.mockResolvedValue(true); // Google says "human" by default
  });

  it("Escenario: Login con el CAPTCHA marcado", async () => {
    // Dado: Ana existe y Google da por bueno el CAPTCHA
    fakeUsersService.findByEmail.mockResolvedValue(fakeUser());
    jest.mocked(verify).mockResolvedValue(true);

    // Cuando: inicia sesión con su token del CAPTCHA
    const result = await authService.login("ana@mail.com", "Secreta123", "browser-token");

    // Entonces: entra (recibe su token) y se ha preguntado a Google por el CAPTCHA
    expect(result).toEqual({ accessToken: "fake-token" });
    expect(fakeJwtService.sign).toHaveBeenCalledWith(expect.objectContaining({ sub: "u1" }));
    expect(fakeRecaptchaService.verify).toHaveBeenCalledWith("browser-token");
  });

  it("Escenario: Saltarse la web y llamar a la API con un captchaToken falso", async () => {
    // Dado: Google dice que el token del CAPTCHA no es válido
    fakeRecaptchaService.verify.mockResolvedValue(false);

    // Cuando: alguien llama a POST /auth/login con ese token
    const promise = authService.login("ana@mail.com", "Secreta123", "fake-token");

    // Entonces: 400 «Confirma que no eres un robot», sin mirar el usuario ni la contraseña
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Confirma que no eres un robot");
    expect(fakeUsersService.findByEmail).not.toHaveBeenCalled();
  });

  it("Escenario: Contraseña incorrecta o email que no existe", async () => {
    fakeUsersService.findByEmail.mockResolvedValue(fakeUser());
    jest.mocked(verify).mockResolvedValue(false);

    await expect(authService.login("ana@mail.com", "otra", "browser-token")).rejects.toThrow(
      "Credenciales no válidas",
    );

    fakeUsersService.findByEmail.mockResolvedValue(undefined);
    await expect(
      authService.login("nadie@mail.com", "Secreta123", "browser-token"),
    ).rejects.toThrow("Credenciales no válidas");
  });

  it("Escenario: Cuenta sin activar", async () => {
    fakeUsersService.findByEmail.mockResolvedValue(
      fakeUser({ name: "Diego", email: "diego@mail.com", status: "PENDING" }),
    );
    jest.mocked(verify).mockResolvedValue(true);

    await expect(
      authService.login("diego@mail.com", "Secreta123", "browser-token"),
    ).rejects.toThrow("Confirma tu email antes de entrar");
  });

  it("Escenario: Cuenta desactivada", async () => {
    fakeUsersService.findByEmail.mockResolvedValue(
      fakeUser({ name: "Pablo", email: "pablo@mail.com", status: "INACTIVE" }),
    );
    jest.mocked(verify).mockResolvedValue(true);

    await expect(
      authService.login("pablo@mail.com", "Secreta123", "browser-token"),
    ).rejects.toThrow(
      "Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com",
    );
  });
});

describe("Registrarse en la tienda", () => {
  function registerDto(overrides: Partial<RegisterDto> = {}): RegisterDto {
    return {
      name: "Ana",
      lastName: "López",
      email: "ana.new@mail.com",
      phone: "611223344",
      password: "Secreta123",
      recaptchaToken: "browser-token",
      ...overrides,
    };
  }

  const clientCalls = () => fakeClient.query.mock.calls as [string, unknown[]][];
  const sqlCalls = () => clientCalls().map((call) => call[0]);

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SHOP_URL = "http://localhost:5173";
    fakeRecaptchaService.verify.mockResolvedValue(true);
    fakePool.connect.mockResolvedValue(fakeClient);
    fakeClient.query.mockResolvedValue({ rows: [] });
    fakeUsersService.createPendingCustomer.mockResolvedValue({
      id: "u1",
      name: "Ana",
      lastName: "López",
      email: "ana.new@mail.com",
      role: "CUSTOMER",
      status: "PENDING",
    });
    fakeMailService.sendVerifyEmail.mockResolvedValue(undefined);
  });

  it("Escenario: Registro correcto", async () => {
    const result = await authService.register(registerDto());

    expect(result).toEqual({ message: "Te hemos enviado un email para confirmar tu cuenta" });

    expect(fakeUsersService.createPendingCustomer).toHaveBeenCalledWith(fakeClient, {
      name: "Ana",
      lastName: "López",
      email: "ana.new@mail.com",
      phone: "611223344",
      passwordHash: "hashed",
    });

    const [, , link] = fakeMailService.sendVerifyEmail.mock.calls[0] as [string, string, string];
    expect(link.startsWith("http://localhost:5173/verify-email?token=")).toBe(true);
    const token = new URL(link).searchParams.get("token") ?? "";
    expect(token).toMatch(/^[0-9a-f]{64}$/);

    const tokenInsert = clientCalls().find((call) => String(call[0]).includes("user_tokens"));
    const tokenHash = tokenInsert?.[1][1];
    expect(tokenHash).not.toBe(token);
    expect(tokenHash).toBe(createHash("sha256").update(token).digest("hex"));

    expect(sqlCalls()[0]).toBe("BEGIN");
    expect(sqlCalls()).toContain("COMMIT");
    expect(sqlCalls()).not.toContain("ROLLBACK");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });

  it("Escenario: Email ya registrado", async () => {
    fakeUsersService.createPendingCustomer.mockRejectedValue({ code: "23505" });

    const promise = authService.register(registerDto({ email: "Ana@Mail.com" }));

    await expect(promise).rejects.toThrow(ConflictException);
    await expect(promise).rejects.toThrow("Ya existe una cuenta con este email");
    expect(sqlCalls()).toContain("ROLLBACK");
    expect(sqlCalls()).not.toContain("COMMIT");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });

  it("Escenario: Sin pasar el CAPTCHA", async () => {
    fakeRecaptchaService.verify.mockResolvedValue(false);

    const promise = authService.register(registerDto());

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Confirma que no eres un robot");

    expect(fakePool.connect).not.toHaveBeenCalled();
  });

  it("Escenario: Intentar registrarse como administrador", async () => {
    await authService.register(registerDto({ role: "ADMIN" }));

    const [, data] = fakeUsersService.createPendingCustomer.mock.calls[0] as [unknown, unknown];
    expect(data).not.toHaveProperty("role");
  });

  it("no crea la cuenta si el email no se puede enviar", async () => {
    fakeMailService.sendVerifyEmail.mockRejectedValue(new Error("The email could not be sent"));

    await expect(authService.register(registerDto())).rejects.toThrow(
      "The email could not be sent",
    );
    expect(sqlCalls()).toContain("ROLLBACK");
    expect(sqlCalls()).not.toContain("COMMIT");
  });
});

describe("Activar la cuenta", () => {
  const sqlCalls = () => (fakeClient.query.mock.calls as [string][]).map((call) => call[0]);

  function userTokenRow(overrides = {}) {
    return { userId: "u1", usedAt: null, expired: false, ...overrides };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SHOP_URL = "http://localhost:5173";
    fakePool.connect.mockResolvedValue(fakeClient);
    fakeClient.query.mockResolvedValue({ rows: [], rowCount: 1 });
    fakeMailService.sendVerifyEmail.mockResolvedValue(undefined);
  });

  it("Escenario: Enlace correcto", async () => {
    // Dado: Ana se ha registrado y su cuenta está PENDIENTE
    fakePool.query.mockResolvedValue({ rows: [userTokenRow()] });

    // Cuando: abre el enlace del email
    const result = await authService.verifyEmail("ana-token");

    // Entonces: su cuenta pasa a ACTIVA y ve el mensaje
    expect(result).toEqual({ message: "Cuenta activada. Ya puedes iniciar sesión" });
    const [, params] = fakePool.query.mock.calls[0] as [string, unknown[]];
    expect(params).toEqual([createHash("sha256").update("ana-token").digest("hex")]);
    expect(sqlCalls()[0]).toBe("BEGIN");
    expect(sqlCalls().some((sql) => sql.includes("UPDATE users"))).toBe(true);
    expect(sqlCalls().some((sql) => sql.includes("UPDATE user_tokens"))).toBe(true);
    expect(sqlCalls()).toContain("COMMIT");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });

  it("Escenario: Enlace caducado", async () => {
    // Dado: el enlace de Ana se envió hace 25 horas
    fakePool.query.mockResolvedValue({ rows: [userTokenRow({ expired: true })] });

    // Cuando: lo abre
    const promise = authService.verifyEmail("ana-token");

    // Entonces: ve el mensaje «El enlace ha caducado» y la cuenta no cambia
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("El enlace ha caducado");
    expect(fakePool.connect).not.toHaveBeenCalled();
  });

  it("Escenario: Enlace caducado - puede pedir que le enviemos otro", async () => {
    // Dado: Ana tiene la cuenta PENDIENTE
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u1",
      name: "Ana",
      email: "ana@mail.com",
      status: "PENDING",
    });
    fakePool.query.mockResolvedValue({ rows: [] });

    // Cuando: pide que le enviemos otro enlace con su email
    const result = await authService.resendVerification("ana@mail.com");

    // Entonces: se guarda un token nuevo y le llega otro email con el enlace
    expect(result).toEqual({
      message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo",
    });
    const [sql] = fakePool.query.mock.calls[0] as [string];
    expect(sql).toContain("INSERT INTO user_tokens");
    const [email, , link] = fakeMailService.sendVerifyEmail.mock.calls[0] as string[];
    expect(email).toBe("ana@mail.com");
    expect(link.startsWith("http://localhost:5173/verify-email?token=")).toBe(true);
  });

  it("pedir otro enlace responde igual si la cuenta no existe", async () => {
    // Dado: no hay ninguna cuenta con ese email
    fakeUsersService.findByEmail.mockResolvedValue(undefined);

    // Cuando: alguien pide otro enlace
    const result = await authService.resendVerification("nadie@mail.com");

    // Entonces: la respuesta es la misma y no se envía ningún email
    expect(result).toEqual({
      message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo",
    });
    expect(fakeMailService.sendVerifyEmail).not.toHaveBeenCalled();
  });

  it("Does not activate an account that is not pending", async () => {
    // Dado: el enlace de Ana es válido, pero un admin ha desactivado su cuenta
    fakePool.query.mockResolvedValue({ rows: [userTokenRow()] });
    fakeClient.query.mockImplementation((sql: string) =>
      Promise.resolve({ rows: [], rowCount: sql.includes("UPDATE users") ? 0 : 1 }),
    );

    // Cuando: Ana abre el enlace
    const promise = authService.verifyEmail("ana-token");

    // Entonces: la cuenta no pasa a ACTIVA y se hace ROLLBACK
    await expect(promise).rejects.toThrow(ForbiddenException);
    await expect(promise).rejects.toThrow(
      "Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com",
    );
    expect(sqlCalls()).toContain("ROLLBACK");
    expect(sqlCalls()).not.toContain("COMMIT");
  });

  it("No envía otro enlace a una cuenta desactivada", async () => {
    // Dado: un admin ha desactivado la cuenta de Ana
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u1",
      name: "Ana",
      email: "ana@mail.com",
      status: "INACTIVE",
    });

    // Cuando: Ana pide otro enlace
    const result = await authService.resendVerification("ana@mail.com");

    // Entonces: la respuesta es la de siempre, pero no se guarda ningún token ni se envía email
    expect(result).toEqual({
      message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo",
    });
    expect(fakePool.query).not.toHaveBeenCalled();
    expect(fakeMailService.sendVerifyEmail).not.toHaveBeenCalled();
  });

  it("Escenario: Enlace ya usado", async () => {
    // Dado: Ana ya activó su cuenta con ese enlace
    fakePool.query.mockResolvedValue({ rows: [userTokenRow({ usedAt: new Date() })] });

    // Cuando: lo vuelve a abrir
    const promise = authService.verifyEmail("ana-token");

    // Entonces: ve el mensaje «Este enlace ya se ha usado»
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Este enlace ya se ha usado");
  });

  it("Escenario: Enlace ya usado - dos peticiones a la vez con el mismo enlace", async () => {
    // Dado: el enlace parece sin usar, pero otra petición lo usa justo antes del UPDATE
    fakePool.query.mockResolvedValue({ rows: [userTokenRow()] });
    fakeClient.query.mockImplementation((sql: string) =>
      Promise.resolve({ rows: [], rowCount: sql.includes("UPDATE user_tokens") ? 0 : 1 }),
    );

    // Cuando: Ana abre el enlace
    const promise = authService.verifyEmail("ana-token");

    // Entonces: ve «Este enlace ya se ha usado» y no se activa nada
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Este enlace ya se ha usado");
    expect(sqlCalls()).toContain("ROLLBACK");
    expect(sqlCalls()).not.toContain("COMMIT");
    expect(sqlCalls().some((sql) => sql.includes("UPDATE users"))).toBe(false);
  });

  it("Escenario: Enlace inventado", async () => {
    // Dado: el token no existe en user_tokens
    fakePool.query.mockResolvedValue({ rows: [] });

    // Cuando: alguien abre /verify-email?token=1234
    const promise = authService.verifyEmail("1234");

    // Entonces: ve el mensaje «El enlace no es válido»
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("El enlace no es válido");
  });
});
