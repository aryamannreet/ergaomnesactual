import { z } from "zod";
import { verifyStudioUser } from "../../../../lib/auth/studio-session";
import { readIdentity } from "../../../../lib/identity/access";
import { json, logEvent, readJson } from "../../../../lib/forms/http";
import { checkRateLimit } from "../../../../lib/security/ratelimit";

export const dynamic = "force-dynamic";

/**
 * Staff only: reveal one pitch's real name and email. Role-checked on the server from a verified Sanity
 * session, rate limited, and audited before anything is decrypted (src/lib/identity/access.ts).
 * No Origin check: the caller is the Studio with a Bearer token, never a browser cookie.
 */
export async function POST(request: Request) {
  const rl = await checkRateLimit("identity", request.headers);
  if (!rl.ok) return json({ ok: false, code: rl.reason === "limited" ? "rateLimited" : "unavailable" }, rl.reason === "limited" ? 429 : 503);

  const user = await verifyStudioUser(request.headers);
  if (!user) return json({ ok: false, code: "rejected" }, 401);

  const body = await readJson(request);
  const parsed = z.object({ pitchId: z.string().regex(/^[a-z2-9]{12}$/) }).safeParse(body ?? {});
  if (!parsed.success) return json({ ok: false, code: "invalid" }, 422);

  const r = await readIdentity(user, parsed.data.pitchId);
  if (r.ok) return json({ ok: true, name: r.name, email: r.email });
  if (r.reason === "forbidden") return json({ ok: false, code: "rejected" }, 403);
  if (r.reason === "notFound") return json({ ok: false, code: "notFound" }, 404);
  logEvent("identity.unavailable");
  return json({ ok: false, code: "unavailable" }, 503);
}
