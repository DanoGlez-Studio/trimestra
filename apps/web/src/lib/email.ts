import "server-only";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends a transactional email.
 *
 * There is no email provider configured yet: the message is printed to the
 * server log so magic links work in development and self-hosted setups.
 * An SMTP transport (configured with environment variables) comes later.
 */
export async function sendEmail(message: OutgoingEmail): Promise<void> {
  console.info(`[email] To: ${message.to}\n[email] Subject: ${message.subject}\n${message.text}`);
}
