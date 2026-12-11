import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { LOGO_CID, LOGO_PNG_BASE64 } from "./emails/logo";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  /** Without it the message goes out as plain text only. */
  html?: string;
  /** Replaces the display name of SMTP_FROM; the address never changes. */
  fromName?: string;
  replyTo?: string;
  attachments?: { filename: string; content: Uint8Array; contentType: string }[];
}

/**
 * Transactional email over SMTP, configured with environment variables:
 *
 *   SMTP_HOST, SMTP_PORT (587), SMTP_SECURE ("true" for 465),
 *   SMTP_USER, SMTP_PASSWORD, SMTP_FROM ("Trimestra <no-reply@…>")
 *
 * Without SMTP_HOST (development, or a self-hosted install that has not set it
 * up) messages are printed to the server log instead of being sent.
 */
let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) return (transporter = null);
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

function sender(fromName?: string): string | { name: string; address: string } {
  const from = process.env.SMTP_FROM ?? "Trimestra <no-reply@localhost>";
  if (!fromName) return from;
  return { name: fromName, address: /<([^<>]+)>\s*$/.exec(from)?.[1] ?? from.trim() };
}

export async function sendEmail(message: OutgoingEmail): Promise<void> {
  const smtp = getTransporter();
  if (!smtp) {
    const files = message.attachments?.map((a) => `${a.filename} (${a.content.byteLength} bytes)`).join(", ");
    console.info(
      `[email] SMTP not configured, not sent.\n[email] To: ${message.to}\n[email] Subject: ${message.subject}` +
        (files ? `\n[email] Attachments: ${files}` : "") +
        `\n${message.text}`,
    );
    return;
  }
  await smtp.sendMail({
    from: sender(message.fromName),
    to: message.to,
    replyTo: message.replyTo,
    subject: message.subject,
    text: message.text,
    html: message.html,
    attachments: [
      ...(message.attachments ?? []).map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content),
        contentType: a.contentType,
      })),
      ...(message.html?.includes(`cid:${LOGO_CID}`)
        ? [
            {
              filename: "trimestra.png",
              content: Buffer.from(LOGO_PNG_BASE64, "base64"),
              contentType: "image/png",
              contentDisposition: "inline" as const,
              cid: LOGO_CID,
            },
          ]
        : []),
    ],
  });
}
