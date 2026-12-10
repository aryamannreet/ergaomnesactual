import type { NewsletterInterest } from "../forms/schemas";

/**
 * Newsletter signup through Buttondown's REST API. We always request type "unactivated", so Buttondown
 * sends its own confirmation email (double opt-in) and the person is subscribed only after clicking it.
 * Subscribers live in Buttondown only; nothing is stored here. We send the address and selected categories
 * (no IP, no user agent, no referrer).
 */
export type SubscribeResult = "pending" | "skipped" | "failed";
type Fetch = typeof fetch;

export async function subscribe(email: string, opts: { env?: NodeJS.ProcessEnv; fetchImpl?: Fetch; interest?: NewsletterInterest } = {}): Promise<SubscribeResult> {
  const env = opts.env ?? process.env;
  if (!env.BUTTONDOWN_API_KEY) return env.NODE_ENV === "production" ? "failed" : "skipped";
  try {
    const tags = opts.interest === "both" ? ["Originals", "Publications"] : opts.interest === "originals" ? ["Originals"] : opts.interest === "publications" ? ["Publications"] : undefined;
    const res = await (opts.fetchImpl ?? fetch)("https://api.buttondown.com/v1/subscribers", {
      method: "POST",
      headers: { Authorization: `Token ${env.BUTTONDOWN_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email_address: email, type: "unactivated", tags }),
      cache: "no-store",
    });
    if (res.ok) return "pending";
    // An address that is already on the list is reported as success too, so the form cannot be used
    // to find out who subscribes. Buttondown re-sends confirmation itself where appropriate.
    if (res.status === 400 || res.status === 409) {
      const body = (await res.json().catch(() => ({}))) as { code?: string };
      if (body.code === "email_already_exists" || body.code === "subscriber_already_exists") return "pending";
    }
    return "failed";
  } catch {
    return "failed";
  }
}
