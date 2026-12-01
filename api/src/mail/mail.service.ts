import { Injectable, Logger } from "@nestjs/common";
import { EmailContent, resetPasswordTemplate, verifyEmailTemplate } from "./mail.templates";

// MAIL_PROVIDER says where the emails go in each environment:
// - "mailpit" (local): to Mailpit, a fake mailbox in Docker. Read them at http://localhost:8025.
//   Nothing leaves your computer.
// - "brevo" (staging and production, in Render): to Brevo (https://www.brevo.com), through its
//   HTTP API. Why not SMTP with Gmail? Render (free plan) blocks the SMTP ports.
// - Not set (tests, CI): the email is NOT sent, it is printed in the console.
const MAILPIT_URL = "http://localhost:8025";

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
    switch (process.env.MAIL_PROVIDER) {
      case "mailpit":
        return this.sendToMailpit(to, email);
      case "brevo":
        return this.sendToBrevo(to, email);
      default:
        this.logger.log(`[email not sent] To: ${to} | ${email.subject}`);
        this.logger.log(email.html);
    }
  }

  // Docs: https://mailpit.axllent.org/docs/api-v1/view.html#post-/api/v1/send
  private async sendToMailpit(to: string, email: EmailContent) {
    const response = await fetch(`${MAILPIT_URL}/api/v1/send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        From: { Name: "Furniro", Email: process.env.MAIL_FROM },
        To: [{ Email: to }],
        Subject: email.subject,
        HTML: email.html,
      }),
    });
    await this.checkResponse("Mailpit", response);
  }

  // Docs: https://developers.brevo.com/reference/sendtransacemail
  private async sendToBrevo(to: string, email: EmailContent) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY ?? "", "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Furniro", email: process.env.MAIL_FROM },
        to: [{ email: to }],
        subject: email.subject,
        htmlContent: email.html,
      }),
    });
    await this.checkResponse("Brevo", response);
  }

  private async checkResponse(provider: string, response: Response) {
    if (!response.ok) {
      // We log the details, but never show them to the user
      this.logger.error(`${provider} ${response.status}: ${await response.text()}`);
      throw new Error("The email could not be sent");
    }
  }
}
