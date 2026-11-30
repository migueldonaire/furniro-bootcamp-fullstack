import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthGuard } from "./auth.guard";
import { AdminGuard } from "./admin.guard";
import { UsersModule } from "../users/users.module";
import { MailModule } from "../mail/mail.module";
import { RecaptchaService } from "./recaptcha.service";

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: { expiresIn: "15m" },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, AdminGuard, RecaptchaService],
  exports: [AuthService, AuthGuard, AdminGuard, UsersModule],
})
export class AuthModule {}
