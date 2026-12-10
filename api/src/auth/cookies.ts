import type { CookieOptions, Request, Response } from "express";

// The session lives in two HttpOnly cookies (FUR-179): JavaScript cannot read them
export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

const ACCESS_MAX_AGE = 5 * 60 * 1000; // 5 minutes, the same as the access token
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days, the same as the refresh token
// The refresh cookie only travels to /auth/refresh and /auth/logout
const REFRESH_PATH = "/api/v1/auth";

// Without cookie-parser: the browser sends "access_token=abc; refresh_token=def"
export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;

  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

// secure: only over HTTPS. Render says it with X-Forwarded-Proto ("trust proxy" in main.ts);
// on your computer there is no HTTPS, so it is false there
function sessionCookie(request: Request): CookieOptions {
  return { httpOnly: true, secure: request.secure, sameSite: "lax" };
}

export function accessCookieOptions(request: Request): CookieOptions {
  return { ...sessionCookie(request), maxAge: ACCESS_MAX_AGE, path: "/" };
}

export function refreshCookieOptions(request: Request): CookieOptions {
  return { ...sessionCookie(request), maxAge: REFRESH_MAX_AGE, path: REFRESH_PATH };
}

// To delete a cookie, the path must be the same one it was created with
export function clearSessionCookies(request: Request, response: Response) {
  response.clearCookie(ACCESS_COOKIE, { ...sessionCookie(request), path: "/" });
  response.clearCookie(REFRESH_COOKIE, { ...sessionCookie(request), path: REFRESH_PATH });
}
