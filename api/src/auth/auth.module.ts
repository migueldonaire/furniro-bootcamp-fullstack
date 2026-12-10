import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthGuard } from "./auth.guard";
import { AdminGuard } from "./admin.guard";
import { RecaptchaService } from "./recaptcha.service";
import { UsersModule } from "../users/users.module";
import { MailModule } from "../mail/mail.module";

@Module({
  imports: [
    MailModule,
    UsersModule,
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        // Short: when it expires, the web asks for a new one with the refresh token (FUR-179)
        signOptions: { expiresIn: "5m" },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, AdminGuard, RecaptchaService],
  exports: [AuthService, AuthGuard, AdminGuard, UsersModule],
})
export class AuthModule {}
