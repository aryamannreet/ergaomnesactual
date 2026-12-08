/**
 * Transactional email through Resend's REST API (no SDK). Plain text only: user input is never
 * put in HTML, and header-bearing values (subject, from) are fixed or stripped of line breaks.
 */
export type MailResult = "sent" | "skipped" | "failed";
export type Mail = { to: string; subject: string; text: string; replyTo?: string };

type Fetch = typeof fetch;
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function mailConfigured(env = process.env) {
  return Boolean(env.RESEND_API_KEY && env.MAIL_FROM);
}

export async function sendMail(mail: Mail, opts: { env?: NodeJS.ProcessEnv; fetchImpl?: Fetch } = {}): Promise<MailResult> {
  const env = opts.env ?? process.env;
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return env.NODE_ENV === "production" ? "failed" : "skipped";
  try {
    const res = await (opts.fetchImpl ?? fetch)("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: oneLine(env.MAIL_FROM), to: [oneLine(mail.to)], subject: oneLine(mail.subject), text: mail.text,
        ...(mail.replyTo ? { reply_to: oneLine(mail.replyTo) } : {}),
      }),
      cache: "no-store",
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
