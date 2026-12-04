/// <reference types="jest" />
import { BadRequestException, ConflictException } from "@nestjs/common";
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
const fakePool = { connect: jest.fn() };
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
