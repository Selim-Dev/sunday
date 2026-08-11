import "server-only";
import { Resend } from "resend";
import { env } from "@/config/env";
import { site } from "@/config/site";

const RESEND_API_KEY = env.RESEND_API_KEY;
const EMAIL_FROM = env.EMAIL_FROM || "onboarding@resend.dev";
const IS_DEV = env.NODE_ENV !== "production";

/** True when outbound email is configured; features degrade to in-app when false. */
export function emailEnabled(): boolean {
  return Boolean(RESEND_API_KEY);
}

type SendResult = { ok: boolean; id?: string; error?: string };
type SendEmailInput = { to: string; subject: string; html: string; text: string };

let resendClient: Resend | null = null;
function getResendClient(): Resend | null {
  if (!RESEND_API_KEY) return null;
  if (!resendClient) resendClient = new Resend(RESEND_API_KEY);
  return resendClient;
}

export function getAppUrl(): string {
  if (env.NEXT_PUBLIC_APP_URL && !env.NEXT_PUBLIC_APP_URL.includes("localhost")) {
    return env.NEXT_PUBLIC_APP_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

async function sendEmail(input: SendEmailInput): Promise<SendResult> {
  const resend = getResendClient();
  if (!resend) {
    // Never log recipient/subject in production — only note the miss.
    if (IS_DEV) {
      console.warn("[email][dev] RESEND_API_KEY not configured — email not sent:", {
        to: input.to,
        subject: input.subject,
      });
    }
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }
  try {
    const result = await resend.emails.send({
      from: EMAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (result.error) return { ok: false, error: result.error.message };
    return { ok: true, id: result.data?.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Email send failed" };
  }
}

/** Branded "Midnight Horizon" transactional email shell. `title` is escaped
 *  because callers derive it from user-editable record names. */
function emailLayout(params: { title: string; body: string }): string {
  const safeTitle = escapeHtml(params.title);
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${safeTitle}</title></head>
  <body style="margin:0;padding:0;background:#0b1b2b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Arial,sans-serif;color:#e6ebf1;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0b1b2b;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
          <tr><td style="background:#0b1b2b;padding:28px 32px;border-bottom:3px solid #e8a33d;">
            <p style="margin:0;font-size:12px;letter-spacing:0.18em;color:#e8a33d;text-transform:uppercase;font-weight:700;">${site.name}</p>
            <h1 style="margin:10px 0 0;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">${safeTitle}</h1>
          </td></tr>
          <tr><td style="padding:32px;color:#1c2733;">${params.body}</td></tr>
          <tr><td style="padding:18px 32px 26px;border-top:1px solid #eef1f4;text-align:center;">
            <p style="margin:0;font-size:12px;color:#5a6675;">${site.name} · ${site.description}</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function button(label: string, url: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:#e8a33d;">
    <a href="${url}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:700;color:#0b1b2b;text-decoration:none;border-radius:8px;">${label}</a>
  </td></tr></table>
  <p style="margin:8px 0 0;font-size:13px;color:#5a6675;">Or paste this link into your browser:<br/><span style="color:#3b7ea1;word-break:break-all;">${url}</span></p>`;
}

export async function sendPasswordResetEmail(input: {
  name: string;
  email: string;
  rawToken: string;
}): Promise<SendResult> {
  const resetUrl = `${getAppUrl()}/reset-password?token=${encodeURIComponent(input.rawToken)}`;
  const subject = `Reset your ${site.name} password`;
  const html = emailLayout({
    title: "Reset your password",
    body: `
      <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#3a4654;">We received a request to reset your password. Click the button below to choose a new one. This link expires in 60 minutes.</p>
      ${button("Reset password", resetUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:#5a6675;">If you didn't request this, you can safely ignore this email — your password won't change.</p>`,
  });
  const text = `Hi ${input.name},

Reset your ${site.name} password using the link below (expires in 60 minutes):
${resetUrl}

If you didn't request this, ignore this email.`;

  // Dev convenience only — the reset URL contains a live token, never log it in prod.
  if (!RESEND_API_KEY && IS_DEV) console.warn("[email][dev] password reset URL:", resetUrl);
  return sendEmail({ to: input.email, subject, html, text });
}

/**
 * Generic branded notification email — reused by approvals, mentions, follow-up
 * digests and web-lead alerts. Best-effort: returns `{ok:false}` (never throws)
 * when email is unconfigured so the in-app path is unaffected.
 */
export async function sendNotificationEmail(input: {
  to: string;
  name?: string;
  subject: string;
  title: string;
  intro: string;
  ctaLabel?: string;
  ctaPath?: string;
  outro?: string;
}): Promise<SendResult> {
  if (!emailEnabled()) return { ok: false, error: "email disabled" };
  const cta = input.ctaLabel && input.ctaPath ? button(input.ctaLabel, `${getAppUrl()}${input.ctaPath}`) : "";
  const greeting = input.name ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Hi ${escapeHtml(input.name)},</p>` : "";
  const html = emailLayout({
    title: input.title,
    body: `${greeting}
      <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#3a4654;">${escapeHtml(input.intro)}</p>
      ${cta}
      ${input.outro ? `<p style="margin:20px 0 0;font-size:13px;color:#5a6675;">${escapeHtml(input.outro)}</p>` : ""}`,
  });
  const text = `${input.name ? `Hi ${input.name},\n\n` : ""}${input.intro}${input.ctaPath ? `\n\n${getAppUrl()}${input.ctaPath}` : ""}`;
  return sendEmail({ to: input.to, subject: input.subject, html, text });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
