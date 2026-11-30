import { Injectable } from "@nestjs/common";

type SiteVerifyResponse = { success: boolean };

@Injectable()
export class RecaptchaService {
  // Asks Google if the token the browser got from the widget is valid
  async verify(token: string): Promise<boolean> {
    const secret = process.env.RECAPTCHA_SECRET;
    if (!secret) {
      throw new Error("RECAPTCHA_SECRET is not defined. Add it to .env (see .env.example)");
    }

    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      // Google expects a form, not JSON
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    if (!response.ok) return false;

    const data = (await response.json()) as SiteVerifyResponse;
    return data.success === true;
  }
}
