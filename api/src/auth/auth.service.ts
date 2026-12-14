import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { hash, verify } from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { Pool } from "pg";
import { MailService } from "../mail/mail.service";
import { UsersService, UserWithPassword } from "../users/users.service";
import { RecaptchaService } from "./recaptcha.service";
import { RegisterDto } from "./register.dto";

const VERIFY_EMAIL_HOURS = 24;
const REFRESH_TOKEN_DAYS = 7;

// The SHA-256 of a token: the database keeps this, never the token itself
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type UserToken = { userId: string; usedAt: Date | null; expired: boolean };

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly pool: Pool,
    private readonly mailService: MailService,
    private readonly recaptchaService: RecaptchaService,
  ) {}

  async login(email: string, password: string, captchaToken: string) {
    // First the CAPTCHA: a robot must not even get to try the password
    const human = await this.recaptchaService.verify(captchaToken);
    if (!human) {
      throw new BadRequestException("Confirma que no eres un robot");
    }

    const user: UserWithPassword | undefined = await this.usersService.findByEmail(email);
    const passwordOk = user ? await verify(user.passwordHash, password) : false;
    if (!user || !passwordOk) {
      throw new UnauthorizedException("Credenciales no válidas");
    }
    if (user.status === "PENDING") {
      throw new ForbiddenException("Confirma tu email antes de entrar");
    }
    if (user.status === "INACTIVE") {
      throw new ForbiddenException(
        "Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com",
      );
    }
    const payload = { sub: user.id };
    const accessToken = this.jwtService.sign(payload);

    // Refresh token: a long random text that lasts 7 days and is saved (hashed) in the database.
    // It is only used to ask for a new access token, and logout can revoke it.
    const refreshToken = randomBytes(32).toString("hex");
    await this.pool.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + make_interval(days => $3))`,
      [user.id, hashToken(refreshToken), REFRESH_TOKEN_DAYS],
    );

    return { accessToken, refreshToken };
  }

  // A new access token (5 minutes) if the refresh token exists, is not revoked and has not expired
  async refresh(refreshToken: string) {
    const { rows } = await this.pool.query<{
      userId: string;
      revokedAt: Date | null;
      expired: boolean;
    }>(
      `SELECT user_id AS "userId", revoked_at AS "revokedAt", expires_at < now() AS expired
       FROM refresh_tokens
       WHERE token_hash = $1`,
      [hashToken(refreshToken)],
    );
    const stored = rows[0];

    if (!stored || stored.revokedAt || stored.expired) {
      throw new UnauthorizedException("Tu sesión ha caducado. Vuelve a iniciar sesión.");
    }

    // AuthGuard still checks on every request that the user exists and is ACTIVE
    return { accessToken: this.jwtService.sign({ sub: stored.userId }) };
  }

  // Revokes the refresh token. The access token already given keeps working
  // until it expires (5 minutes at most): that is the trade-off of this design.
  async logout(refreshToken: string) {
    await this.pool.query(
      "UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL",
      [hashToken(refreshToken)],
    );
    // Same answer if the token does not exist: logging out twice is not an error
    return { message: "Sesión cerrada" };
  }

  async register(dto: RegisterDto) {
    const human = await this.recaptchaService.verify(dto.recaptchaToken);
    if (!human) {
      throw new BadRequestException("Confirma que no eres un robot");
    }

    const passwordHash = await hash(dto.password);

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const user = await this.usersService.createPendingCustomer(client, {
        name: dto.name,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
      });

      await client.query(
        `INSERT INTO user_tokens (user_id, type, token_hash, expires_at)
     VALUES ($1, 'VERIFY_EMAIL', $2, now() + make_interval(hours => $3))`,
        [user.id, tokenHash, VERIFY_EMAIL_HOURS],
      );

      const link = `${process.env.SHOP_URL}/verify-email?token=${token}`;
      await this.mailService.sendVerifyEmail(user.email, user.name, link);

      await client.query("COMMIT");
      return { message: "Te hemos enviado un email para confirmar tu cuenta" };
    } catch (error) {
      await client.query("ROLLBACK");
      if (isUniqueViolation(error)) {
        throw new ConflictException("Ya existe una cuenta con este email");
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async verifyEmail(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const { rows } = await this.pool.query<UserToken>(
      `SELECT user_id AS "userId", used_at AS "usedAt", expires_at < now() AS expired
       FROM user_tokens
       WHERE token_hash = $1 AND type = 'VERIFY_EMAIL'`,
      [tokenHash],
    );
    const userToken = rows[0];

    if (!userToken) {
      throw new BadRequestException("El enlace no es válido");
    }
    if (userToken.usedAt) {
      throw new BadRequestException("Este enlace ya se ha usado");
    }
    if (userToken.expired) {
      throw new BadRequestException("El enlace ha caducado");
    }

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const { rowCount } = await client.query(
        "UPDATE user_tokens SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL",
        [tokenHash],
      );
      if (rowCount === 0) {
        throw new BadRequestException("Este enlace ya se ha usado");
      }
      const activated = await client.query(
        "UPDATE users SET status = 'ACTIVE' WHERE id = $1 AND status <> 'INACTIVE'",
        [userToken.userId],
      );
      if (activated.rowCount === 0) {
        throw new ForbiddenException(
          "Tu cuenta está desactivada. Escríbenos a furnirobootcampfullstack@gmail.com",
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    return { message: "Cuenta activada. Ya puedes iniciar sesión" };
  }

  async resendVerification(email: string) {
    const user = await this.usersService.findByEmail(email);

    if (user && user.status === "PENDING") {
      const token = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");

      await this.pool.query(
        `INSERT INTO user_tokens (user_id, type, token_hash, expires_at)
         VALUES ($1, 'VERIFY_EMAIL', $2, now() + make_interval(hours => $3))`,
        [user.id, tokenHash, VERIFY_EMAIL_HOURS],
      );

      const link = `${process.env.SHOP_URL}/verify-email?token=${token}`;
      await this.mailService.sendVerifyEmail(user.email, user.name, link);
    }

    return { message: "Si la cuenta está pendiente, te enviaremos un enlace nuevo" };
  }

  async forgotPassword(email: string, app = "shop") {
    // Same answer whether the email exists or not: nobody can find out who is registered
    const message = "Si existe una cuenta con ese email, te hemos enviado un enlace";

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message };
    }
    // Only admins can enter the backoffice: no email for the others, but the same answer
    if (app === "backoffice" && user.role !== "ADMIN") {
      return { message };
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    await this.pool.query(
      `INSERT INTO user_tokens (user_id, type, token_hash, expires_at)
       VALUES ($1, 'RESET_PASSWORD', $2, now() + interval '30 minutes')`,
      [user.id, tokenHash],
    );

    // The link opens the same web where the user asked for the email
    const webUrl = app === "backoffice" ? process.env.BACKOFFICE_URL : process.env.SHOP_URL;
    const link = `${webUrl}/reset-password?token=${token}`;
    await this.mailService.sendResetPassword(user.email, user.name, link);

    return { message };
  }

  async resetPassword(token: string, password: string) {
    // In the database there is only the hash of the token, so we look for the hash
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const result = await this.pool.query<{
      id: string;
      userId: string;
      usedAt: Date | null;
      expired: boolean;
    }>(
      `SELECT id, user_id AS "userId", used_at AS "usedAt", expires_at < now() AS expired
       FROM user_tokens
       WHERE token_hash = $1 AND type = 'RESET_PASSWORD'`,
      [tokenHash],
    );
    const userToken = result.rows[0];

    if (!userToken) {
      throw new BadRequestException("El enlace no es válido");
    }
    if (userToken.usedAt) {
      throw new BadRequestException("Este enlace ya se ha usado");
    }
    if (userToken.expired) {
      throw new BadRequestException("El enlace ha caducado");
    }

    const passwordHash = await hash(password);

    // All the changes or none: link marked as used, new password and old links cancelled
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      // Only works if nobody has used the link yet. If two requests arrive at the
      // same time, the second one finds used_at already set and changes 0 rows.
      const marked = await client.query(
        "UPDATE user_tokens SET used_at = now() WHERE id = $1 AND used_at IS NULL",
        [userToken.id],
      );
      if (marked.rowCount === 0) {
        throw new BadRequestException("Este enlace ya se ha usado");
      }

      await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
        passwordHash,
        userToken.userId,
      ]);

      // The other links Ana asked for stop working too
      await client.query(
        `UPDATE user_tokens SET used_at = now()
         WHERE user_id = $1 AND type = 'RESET_PASSWORD' AND used_at IS NULL`,
        [userToken.userId],
      );

      // FUR-201: all her open sessions are closed. If someone else was inside her account,
      // their refresh token stops working (the access token lasts 5 minutes at most).
      await client.query(
        "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
        [userToken.userId],
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    return { message: "Contraseña cambiada. Ya puedes iniciar sesión" };
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
