/// <reference types="jest" />
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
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
const fakeMailService = { sendVerifyEmail: jest.fn(), sendResetPassword: jest.fn() };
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
    fakePool.query.mockResolvedValue({ rows: [], rowCount: 1 }); // the INSERT of the refresh token
  });

  it("Escenario: Login con el CAPTCHA marcado", async () => {
    // Dado: Ana existe y Google da por bueno el CAPTCHA
    fakeUsersService.findByEmail.mockResolvedValue(fakeUser());
    jest.mocked(verify).mockResolvedValue(true);

    // Cuando: inicia sesión con su token del CAPTCHA
    const result = await authService.login("ana@mail.com", "Secreta123", "browser-token");

    // Entonces: entra (recibe su token) y se ha preguntado a Google por el CAPTCHA
    expect(result.accessToken).toBe("fake-token");
    expect(typeof result.refreshToken).toBe("string");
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

describe("FUR-26 Activate the account", () => {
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

  it("Scenario: Valid link", async () => {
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

  it("Scenario: Expired link", async () => {
    // Dado: el enlace de Ana se envió hace 25 horas
    fakePool.query.mockResolvedValue({ rows: [userTokenRow({ expired: true })] });

    // Cuando: lo abre
    const promise = authService.verifyEmail("ana-token");

    // Entonces: ve el mensaje «El enlace ha caducado» y la cuenta no cambia
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("El enlace ha caducado");
    expect(fakePool.connect).not.toHaveBeenCalled();
  });

  it("Scenario: Expired link - can ask for a new one", async () => {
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

  it("asking for a new link answers the same if the account does not exist", async () => {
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

  it("Does not activate a deactivated account", async () => {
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

  it("Does not send a new link to a deactivated account", async () => {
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

  it("Scenario: Link already used", async () => {
    // Dado: Ana ya activó su cuenta con ese enlace
    fakePool.query.mockResolvedValue({ rows: [userTokenRow({ usedAt: new Date() })] });

    // Cuando: lo vuelve a abrir
    const promise = authService.verifyEmail("ana-token");

    // Entonces: ve el mensaje «Este enlace ya se ha usado»
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Este enlace ya se ha usado");
  });

  it("Scenario: Link already used - two requests with the same link at the same time", async () => {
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

  it("Scenario: Made-up link", async () => {
    // Dado: el token no existe en user_tokens
    fakePool.query.mockResolvedValue({ rows: [] });

    // Cuando: alguien abre /verify-email?token=1234
    const promise = authService.verifyEmail("1234");

    // Entonces: ve el mensaje «El enlace no es válido»
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("El enlace no es válido");
  });
});

describe("Recover password in the shop", () => {
  const SAME_MESSAGE = "Si existe una cuenta con ese email, te hemos enviado un enlace";

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SHOP_URL = "http://localhost:5173";
    fakePool.connect.mockResolvedValue(fakeClient);
    fakePool.query.mockResolvedValue({ rows: [] });
    // rowCount: 1 = the UPDATE changed one row (the normal case)
    fakeClient.query.mockResolvedValue({ rows: [], rowCount: 1 });
  });

  it("Scenario: Ask for the email", async () => {
    // Given: Ana has an account
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u1",
      name: "Ana",
      email: "ana@mail.com",
    });

    // When: she asks for the email
    const result = await authService.forgotPassword("ana@mail.com");

    // Then: she sees the message and gets an email with the link
    expect(result).toEqual({ message: SAME_MESSAGE });
    const [to, name, link] = fakeMailService.sendResetPassword.mock.calls[0] as string[];
    expect(to).toBe("ana@mail.com");
    expect(name).toBe("Ana");
    expect(link.startsWith("http://localhost:5173/reset-password?token=")).toBe(true);

    // And: a RESET_PASSWORD token is saved (only its hash) for 30 minutes
    const token = new URL(link).searchParams.get("token") ?? "";
    const [sql, params] = fakePool.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("'RESET_PASSWORD'");
    expect(sql).toContain("30 minutes");
    expect(params).toEqual(["u1", createHash("sha256").update(token).digest("hex")]);
  });

  it("Scenario: Email that does not exist", async () => {
    // Given: nobody has the email "nadie@mail.com"
    fakeUsersService.findByEmail.mockResolvedValue(undefined);

    // When: someone asks for the email
    const result = await authService.forgotPassword("nadie@mail.com");

    // Then: they see the same message and no email is sent
    expect(result).toEqual({ message: SAME_MESSAGE });
    expect(fakeMailService.sendResetPassword).not.toHaveBeenCalled();
    expect(fakePool.query).not.toHaveBeenCalled();
  });

  it("Scenario: Choose the new password", async () => {
    // Given: Ana has opened a valid link
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: false }],
    });

    // When: she writes "NuevaClave1"
    const result = await authService.resetPassword("abc", "NuevaClave1");

    // Then: she sees the message
    expect(result).toEqual({ message: "Contraseña cambiada. Ya puedes iniciar sesión" });

    // And: the token was looked up by its hash
    const [, selectParams] = fakePool.query.mock.calls[0] as [string, unknown[]];
    expect(selectParams).toEqual([createHash("sha256").update("abc").digest("hex")]);

    // And: the new password is saved (hashed) and the link is marked as used
    const calls = fakeClient.query.mock.calls as [string, unknown[]][];
    const passwordUpdate = calls.find((call) => call[0].includes("UPDATE users"));
    expect(passwordUpdate?.[1]).toEqual(["hashed", "u1"]);
    const tokenUpdate = calls.find((call) => call[0].includes("UPDATE user_tokens"));
    expect(tokenUpdate?.[0]).toContain("used_at = now()");
    expect(calls.map((call) => call[0])).toContain("COMMIT");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });

  it("Scenario: Expired link", async () => {
    // Given: the link was sent 31 minutes ago
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: true }],
    });

    // When: Ana uses it
    const promise = authService.resetPassword("abc", "NuevaClave1");

    // Then: she sees «El enlace ha caducado» and the password does not change
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("El enlace ha caducado");
    expect(fakePool.connect).not.toHaveBeenCalled();
  });

  it("Scenario: Link already used", async () => {
    // Given: Ana already changed her password with that link
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: new Date(), expired: false }],
    });

    // When: she uses it again
    const promise = authService.resetPassword("abc", "NuevaClave1");

    // Then: she sees «Este enlace ya se ha usado» and the password does not change
    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Este enlace ya se ha usado");
    expect(fakePool.connect).not.toHaveBeenCalled();
  });

  it("rejects a link that does not exist", async () => {
    // Given: a token that is not in the database
    fakePool.query.mockResolvedValue({ rows: [] });

    // When: someone uses it
    const promise = authService.resetPassword("made-up", "NuevaClave1");

    // Then: «El enlace no es válido»
    await expect(promise).rejects.toThrow("El enlace no es válido");
  });

  it("the same link used twice at the same time", async () => {
    // Given: the link looked valid, but another request used it just before
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: false }],
    });
    fakeClient.query.mockImplementation((sql: string) =>
      Promise.resolve({ rows: [], rowCount: sql.includes("UPDATE user_tokens") ? 0 : 1 }),
    );

    // When: this request tries to mark the link as used
    const promise = authService.resetPassword("abc", "NuevaClave1");

    // Then: «Este enlace ya se ha usado», the password does not change and nothing is saved
    await expect(promise).rejects.toThrow("Este enlace ya se ha usado");
    const sqls = (fakeClient.query.mock.calls as [string][]).map((call) => call[0]);
    expect(sqls.find((sql) => sql.includes("UPDATE user_tokens"))).toContain("used_at IS NULL");
    expect(sqls.some((sql) => sql.includes("UPDATE users"))).toBe(false);
    expect(sqls).toContain("ROLLBACK");
    expect(sqls).not.toContain("COMMIT");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });

  it("old links stop working after the password changes", async () => {
    // Given: Ana asked for the email several times and opens one of the links
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: false }],
    });

    // When: she changes her password
    await authService.resetPassword("abc", "NuevaClave1");

    // Then: all her other RESET_PASSWORD links are marked as used too
    const calls = fakeClient.query.mock.calls as [string, unknown[]][];
    const otherLinks = calls.find((call) => call[0].includes("WHERE user_id = $1"));
    expect(otherLinks?.[0]).toContain("UPDATE user_tokens SET used_at = now()");
    expect(otherLinks?.[0]).toContain("type = 'RESET_PASSWORD'");
    expect(otherLinks?.[1]).toEqual(["u1"]);
  });

  it("FUR-201: all her open sessions are closed after the password changes", async () => {
    // Given: Ana has sessions open (maybe someone else got in) and opens a valid link
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: false }],
    });

    // When: she changes her password
    await authService.resetPassword("abc", "NuevaClave1");

    // Then: all her refresh tokens that were still open are revoked, in the same transaction
    const calls = fakeClient.query.mock.calls as [string, unknown[]][];
    const revokedSessions = calls.find((call) => call[0].includes("UPDATE refresh_tokens"));
    expect(revokedSessions?.[0]).toContain("SET revoked_at = now()");
    expect(revokedSessions?.[0]).toContain("WHERE user_id = $1 AND revoked_at IS NULL");
    expect(revokedSessions?.[1]).toEqual(["u1"]);
    const sqls = calls.map((call) => call[0]);
    expect(sqls.indexOf(revokedSessions?.[0] ?? "")).toBeLessThan(sqls.indexOf("COMMIT"));
  });

  it("does not change the password if an UPDATE fails", async () => {
    // Given: a valid link, but the database fails when saving the password
    fakePool.query.mockResolvedValue({
      rows: [{ id: "t1", userId: "u1", usedAt: null, expired: false }],
    });
    fakeClient.query.mockImplementation((sql: string) =>
      sql.includes("UPDATE users")
        ? Promise.reject(new Error("database error"))
        : Promise.resolve({ rows: [], rowCount: 1 }),
    );

    // When: Ana changes her password
    const promise = authService.resetPassword("abc", "NuevaClave1");

    // Then: the error goes up, everything is undone (ROLLBACK) and the connection is freed
    await expect(promise).rejects.toThrow("database error");
    const sqls = (fakeClient.query.mock.calls as [string][]).map((call) => call[0]);
    expect(sqls).toContain("ROLLBACK");
    expect(sqls).not.toContain("COMMIT");
    expect(fakeClient.release).toHaveBeenCalledTimes(1);
  });
});

describe("Recover password in the backoffice", () => {
  const SAME_MESSAGE = "Si existe una cuenta con ese email, te hemos enviado un enlace";

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BACKOFFICE_URL = "http://localhost:5174";
    fakePool.query.mockResolvedValue({ rows: [] });
  });

  it("Scenario: Ask for the email", async () => {
    // Given: Luis is an admin
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u2",
      name: "Luis",
      email: "luis@furniro.com",
      role: "ADMIN",
    });

    // When: he asks for the email from the backoffice
    const result = await authService.forgotPassword("luis@furniro.com", "backoffice");

    // Then: he gets an email with a link that opens the backoffice
    expect(result).toEqual({ message: SAME_MESSAGE });
    const [to, , link] = fakeMailService.sendResetPassword.mock.calls[0] as string[];
    expect(to).toBe("luis@furniro.com");
    expect(link.startsWith("http://localhost:5174/reset-password?token=")).toBe(true);
  });

  it("Scenario: A customer asks for it from the backoffice", async () => {
    // Given: Ana is a customer, not an admin
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u1",
      name: "Ana",
      email: "ana@mail.com",
      role: "CUSTOMER",
    });

    // When: someone writes "ana@mail.com" in the backoffice
    const result = await authService.forgotPassword("ana@mail.com", "backoffice");

    // Then: they see the same message and no email is sent
    expect(result).toEqual({ message: SAME_MESSAGE });
    expect(fakeMailService.sendResetPassword).not.toHaveBeenCalled();
    expect(fakePool.query).not.toHaveBeenCalled();
  });
});

describe("FUR-179 Refresh token", () => {
  // What the SELECT of refresh() finds in refresh_tokens
  function storedToken(overrides: { revokedAt?: Date | null; expired?: boolean } = {}) {
    return { rows: [{ userId: "u1", revokedAt: null, expired: false, ...overrides }] };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    fakeJwtService.sign.mockReturnValue("new-access-token");
    fakeRecaptchaService.verify.mockResolvedValue(true);
    fakePool.query.mockResolvedValue({ rows: [], rowCount: 1 });
  });

  it("login saves only the hash of the refresh token, for 7 days", async () => {
    fakeUsersService.findByEmail.mockResolvedValue({
      id: "u1",
      email: "ana@mail.com",
      passwordHash: "$argon2id$hash",
      status: "ACTIVE",
    });
    jest.mocked(verify).mockResolvedValue(true);

    const { refreshToken } = await authService.login("ana@mail.com", "Secreta123", "captcha");

    const [sql, params] = fakePool.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("INSERT INTO refresh_tokens");
    expect(params).toEqual(["u1", createHash("sha256").update(refreshToken).digest("hex"), 7]);
    expect(params).not.toContain(refreshToken);
  });

  it("Refresh with a valid token gives a new access token", async () => {
    fakePool.query.mockResolvedValue(storedToken());

    const result = await authService.refresh("valid-refresh-token");

    expect(result).toEqual({ accessToken: "new-access-token" });
    expect(fakeJwtService.sign).toHaveBeenCalledWith({ sub: "u1" });
    expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("FROM refresh_tokens"), [
      createHash("sha256").update("valid-refresh-token").digest("hex"),
    ]);
  });

  it("Refresh after logout answers 401", async () => {
    await authService.logout("ana-refresh-token");
    expect(fakePool.query).toHaveBeenCalledWith(expect.stringContaining("SET revoked_at = now()"), [
      createHash("sha256").update("ana-refresh-token").digest("hex"),
    ]);

    fakePool.query.mockResolvedValue(storedToken({ revokedAt: new Date() }));
    const promise = authService.refresh("ana-refresh-token");

    await expect(promise).rejects.toThrow(UnauthorizedException);
    expect(fakeJwtService.sign).not.toHaveBeenCalled();
  });

  it("Refresh with an expired token answers 401", async () => {
    fakePool.query.mockResolvedValue(storedToken({ expired: true }));

    await expect(authService.refresh("old-refresh-token")).rejects.toThrow(UnauthorizedException);
    expect(fakeJwtService.sign).not.toHaveBeenCalled();
  });

  it("Refresh with a token revoked by hand answers 401", async () => {
    // UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = '...' (done in the database)
    fakePool.query.mockResolvedValue(storedToken({ revokedAt: new Date("2026-12-10T10:00:00Z") }));

    await expect(authService.refresh("revoked-refresh-token")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("Refresh with an invented token answers 401", async () => {
    fakePool.query.mockResolvedValue({ rows: [] });

    await expect(authService.refresh("invented")).rejects.toThrow(UnauthorizedException);
    expect(fakeJwtService.sign).not.toHaveBeenCalled();
  });

  it("logout answers the same if the token does not exist", async () => {
    fakePool.query.mockResolvedValue({ rows: [], rowCount: 0 });

    await expect(authService.logout("invented")).resolves.toEqual({ message: "Sesión cerrada" });
  });
});
