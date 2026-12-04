import crypto from "crypto";
import nodemailer from "nodemailer";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export function getSmtpConfig(): SmtpConfig | null {
  const user = (process.env.SMTP_USER || process.env.EMAIL_SMTP || "").trim();
  const rawPass = (process.env.SMTP_PASS || process.env.APP_PASS_SMTP || "").trim();
  const pass = rawPass.replace(/\s+/g, "");
  if (!user || !pass) return null;

  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || "465") || 465;
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  const from = (process.env.SMTP_FROM || `DentsWeb Motion <${user}>`).trim();

  return { host, port, secure, user, pass, from };
}

export function isMailerConfigured(): boolean {
  return getSmtpConfig() !== null;
}

function createTransporter(cfg: SmtpConfig) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure, // true for port 465 (SMTPS SSL/TLS)
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    tls: {
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export async function sendTransactionalEmail(opts: SendMailOptions): Promise<{
  sent: boolean;
  messageId?: string;
  error?: string;
}> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    return { sent: false, error: "SMTP belum dikonfigurasi." };
  }

  const recipient = opts.to.trim().toLowerCase();
  // Protect Gmail sender reputation: never dispatch live SMTP to RFC 2606 / E2E test domains
  if (/@(example\.(com|org|net)|test\.com|localhost)$|\.(invalid|local)$/i.test(recipient)) {
    return { sent: false, error: "Skipped reserved test domain recipient." };
  }

  try {
    const transporter = createTransporter(cfg);
    const refId = crypto.randomUUID();
    const info = await transporter.sendMail({
      from: cfg.from,
      to: recipient,
      replyTo: opts.replyTo || cfg.user,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      headers: {
        // Unique entity reference prevents Gmail from tangling separate transactional threads
        "X-Entity-Ref-ID": refId,
        "Auto-Submitted": "auto-generated",
        "X-Priority": "3",
      },
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("SMTP sendTransactionalEmail failed:", msg);
    return { sent: false, error: msg };
  }
}

export async function verifySmtpConnection(): Promise<{ ok: boolean; error?: string }> {
  const cfg = getSmtpConfig();
  if (!cfg) return { ok: false, error: "SMTP credentials missing in environment." };
  try {
    const transporter = createTransporter(cfg);
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
