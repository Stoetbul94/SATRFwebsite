/** Sends emails with Resend. Without RESEND_API_KEY nothing is sent and the website works as before. */

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

const BATCH_SIZE = 100;
const TIMEOUT_MS = 8000;
const DEFAULT_FROM = 'SATRF <no-reply@rifleshooting.co.za>';

export function isEmailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

/**
 * Returns how many emails were accepted. It never throws: a failed email must
 * not undo an entry, an approval or an event that is already saved.
 */
export async function sendEmails(messages: EmailMessage[]): Promise<number> {
  if (!isEmailEnabled()) return 0;
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO;
  let sent = 0;

  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE);
    try {
      const response = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          'User-Agent': 'satrf-website',
        },
        body: JSON.stringify(
          batch.map(({ to, ...rest }) => ({ from, to: [to], ...rest, ...(replyTo ? { reply_to: replyTo } : {}) }))
        ),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // The answer can repeat email addresses, so only the status goes in the log.
      if (!response.ok) throw new Error(`status ${response.status}`);
      sent += batch.length;
    } catch (error) {
      console.error('Emails were not sent:', error instanceof Error ? error.message : 'unknown error');
    }
  }
  return sent;
}
