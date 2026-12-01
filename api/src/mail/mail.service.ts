import { Injectable, Logger } from "@nestjs/common";
import { EmailContent, resetPasswordTemplate, verifyEmailTemplate } from "./mail.templates";

// Where the emails go:
// - Local, with MAILPIT_URL: to Mailpit, a fake mailbox in Docker (http://localhost:8025).
//   Nothing leaves your computer, even if there is a Brevo key in your .env.
// - Staging and production, with BREVO_API_KEY: to Brevo (https://www.brevo.com), through
//   its HTTP API. Why not SMTP with Gmail? Render (free plan) blocks the SMTP ports.
// - Without any of them (tests, CI): the email is NOT sent, it is printed in the console.
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendVerifyEmail(to: string, name: string, link: string) {
    await this.send(to, verifyEmailTemplate(name, link));
  }

  async sendResetPassword(to: string, name: string, link: string) {
    await this.send(to, resetPasswordTemplate(name, link));
  }

  private async send(to: string, email: EmailContent) {
    const mailpitUrl = process.env.MAILPIT_URL;
    if (mailpitUrl) {
      await this.sendToMailpit(mailpitUrl, to, email);
      return;
    }

    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
      this.logger.log(`[email not sent] To: ${to} | ${email.subject}`);
      this.logger.log(email.html);
      return;
    }

    // Docs: https://developers.brevo.com/reference/sendtransacemail
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Furniro", email: process.env.MAIL_FROM },
        to: [{ email: to }],
        subject: email.subject,
        htmlContent: email.html,
      }),
    });

    if (!response.ok) {
      // We log the details, but never show them to the user
      this.logger.error(`Brevo ${response.status}: ${await response.text()}`);
      throw new Error("The email could not be sent");
    }
  }

  // Docs: https://mailpit.axllent.org/docs/api-v1/view.html#post-/api/v1/send
  private async sendToMailpit(mailpitUrl: string, to: string, email: EmailContent) {
    const response = await fetch(`${mailpitUrl}/api/v1/send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        From: { Name: "Furniro", Email: process.env.MAIL_FROM },
        To: [{ Email: to }],
        Subject: email.subject,
        HTML: email.html,
      }),
    });

    if (!response.ok) {
      this.logger.error(`Mailpit ${response.status}: ${await response.text()}`);
      throw new Error("The email could not be sent");
    }
  }
}
