import { verifyStudioUser } from "../../../../lib/auth/studio-session";
import { readAuditLog } from "../../../../lib/identity/access";
import { json, logEvent } from "../../../../lib/forms/http";
import { checkRateLimit } from "../../../../lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** Staff only: the most recent identity accesses (who, role, action, record id, time). Contains no personal data. */
export async function POST(request: Request) {
  const rl = await checkRateLimit("identity", request.headers);
  if (!rl.ok) return json({ ok: false, code: rl.reason === "limited" ? "rateLimited" : "unavailable" }, rl.reason === "limited" ? 429 : 503);

  const user = await verifyStudioUser(request.headers);
  if (!user) return json({ ok: false, code: "rejected" }, 401);

  const r = await readAuditLog(user, 100);
  if (r.ok) return json({ ok: true, entries: r.entries });
  if (r.reason === "forbidden") return json({ ok: false, code: "rejected" }, 403);
  logEvent("identity.audit_unavailable");
  return json({ ok: false, code: "unavailable" }, 503);
}
