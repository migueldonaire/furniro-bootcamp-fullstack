import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
  HttpCode,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiCookieAuth } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  clearSessionCookies,
  readCookie,
  refreshCookieOptions,
} from "./cookies";
import { LoginDto } from "./login.dto";
import { RegisterDto } from "./register.dto";
import { ResendVerificationDto } from "./resend-verification.dto";
import { VerifyEmailDto } from "./verify-email.dto";
import { ForgotPasswordDto } from "./forgot-password.dto";
import { ResetPasswordDto } from "./reset-password.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // The tokens go in HttpOnly cookies, NOT in the body: JavaScript must not see them.
  // passthrough: Nest still sends what we return; we only add the cookies
  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, refreshToken } = await this.authService.login(
      loginDto.email,
      loginDto.password,
      loginDto.captchaToken,
    );
    response.cookie(ACCESS_COOKIE, accessToken, accessCookieOptions(request));
    response.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions(request));
    return { message: "Sesión iniciada" };
  }

  // No AuthGuard: the access token may have expired, that is why we are here
  @Post("refresh")
  @HttpCode(200)
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = readCookie(request, REFRESH_COOKIE);
    if (!refreshToken) {
      throw new UnauthorizedException("Tu sesión ha caducado. Vuelve a iniciar sesión.");
    }
    const { accessToken } = await this.authService.refresh(refreshToken);
    response.cookie(ACCESS_COOKIE, accessToken, accessCookieOptions(request));
    return { message: "Sesión renovada" };
  }

  // No AuthGuard either: the refresh cookie is enough to close the session
  @Post("logout")
  @HttpCode(200)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = readCookie(request, REFRESH_COOKIE);
    if (refreshToken) {
      await this.authService.logout(refreshToken);
    }
    clearSessionCookies(request, response);
    return { message: "Sesión cerrada" };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiCookieAuth("access_token")
  me(@Req() request: Request) {
    if (!request.user) {
      throw new UnauthorizedException("No has iniciado sesión");
    }

    const { id, name, lastName, email, role } = request.user;
    return { id, name, lastName, email, role };
  }

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("verify-email")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @Post("resend-verification")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  resendVerification(@Body() dto: ResendVerificationDto) {
    return this.authService.resendVerification(dto.email);
  }

  @Post("forgot-password")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email, dto.app);
  }

  @Post("reset-password")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.password);
  }
}
