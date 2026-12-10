/**
 * Cloudflare Turnstile server-side verification.
 * Only the token and our secret are sent. The visitor's address is deliberately NOT forwarded (`remoteip`),
 * which Cloudflare treats as optional, so no address leaves this server for the challenge.
 */
export const TURNSTILE_FIELD = "cf_turnstile_token";
export const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type ChallengeResult = "ok" | "failed" | "unavailable" | "skipped";
type Fetch = typeof fetch;

export async function verifyTurnstile(
  token: unknown,
  opts: { env?: NodeJS.ProcessEnv; fetchImpl?: Fetch; expectedHost: string },
): Promise<ChallengeResult> {
  const env = opts.env ?? process.env;
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return env.NODE_ENV === "production" ? "unavailable" : "skipped";
  if (typeof token !== "string" || token.length < 10 || token.length > 2048) return "failed";
  try {
    const res = await (opts.fetchImpl ?? fetch)(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }).toString(),
      cache: "no-store",
    });
    if (!res.ok) return "unavailable";
    const out = (await res.json()) as { success?: boolean; hostname?: string; "error-codes"?: string[] };
    // A wrong or missing secret is our configuration fault, not the visitor's: report it as unavailable.
    if (out["error-codes"]?.some((c) => c === "invalid-input-secret" || c === "missing-input-secret")) return "unavailable";
    if (out.success !== true) return "failed";
    // A token minted for another site must not pass. Cloudflare's published test keys report "example.com".
    const isTestKey = env.NODE_ENV !== "production" && /^[123]x0{20,}/.test(secret);
    if (!isTestKey && out.hostname !== opts.expectedHost) return "failed";
    return "ok";
  } catch {
    return "unavailable";
  }
}
