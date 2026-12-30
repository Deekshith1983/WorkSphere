import nodemailer, { type Transporter } from "nodemailer";

import { env } from "../config/env";
import type { UserRole } from "../db/types";

let cachedTransporter: Transporter | null = null;

function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

export function buildPasswordResetLink(role: UserRole, token: string): string {
  const encoded = encodeURIComponent(token);
  if (role === "admin") {
    return `${env.WEB_APP_URL}/reset-password?token=${encoded}`;
  }
  return `${env.MOBILE_APP_SCHEME}://reset-password?token=${encoded}`;
}

export const emailService = {
  isConfigured: isSmtpConfigured,

  async sendPasswordResetEmail(options: {
    to: string;
    name: string;
    role: UserRole;
    token: string;
    expiresIn: string;
  }): Promise<{ sent: boolean; resetLink: string }> {
    const resetLink = buildPasswordResetLink(options.role, options.token);
    const transporter = getTransporter();
    const targetLabel =
      options.role === "admin" ? "WorkSphere Web Console" : "WorkSphere App";

    if (!transporter) {
      if (env.NODE_ENV !== "production") {
        console.log(
          `[SMTP not configured — dev reset link] To: ${options.to} (${options.role}) | Expires: ${options.expiresIn} | Link: ${resetLink}`
        );
      }
      return { sent: false, resetLink };
    }

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #13233F;">
        <h2 style="margin: 0 0 12px;">Reset your WorkSphere password</h2>
        <p style="margin: 0 0 16px; line-height: 1.5; color: #475569;">
          Hi ${options.name}, we received a request to reset your password for the ${targetLabel}.
          Click the button below to choose a new password. This link expires in <strong>${options.expiresIn}</strong> and can only be used once.
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetLink}" style="display: inline-block; background-color: #0F766E; color: #FFFFFF; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 8px;">
            Reset Password
          </a>
        </p>
        <p style="margin: 16px 0 0; font-size: 13px; color: #64748B; word-break: break-all;">
          If the button does not work, copy and open this link:<br />
          <a href="${resetLink}" style="color: #0F766E;">${resetLink}</a>
        </p>
        <p style="margin: 20px 0 0; font-size: 12px; color: #94A3B8;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `;

    const text = [
      `Hi ${options.name},`,
      ``,
      `Reset your WorkSphere password using this link (expires in ${options.expiresIn}, single-use):`,
      resetLink,
      ``,
      `If you didn't request this, you can safely ignore this email.`,
    ].join("\n");

    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: options.to,
      subject: "Reset your WorkSphere password",
      text,
      html,
    });

    return { sent: true, resetLink };
  },
};
