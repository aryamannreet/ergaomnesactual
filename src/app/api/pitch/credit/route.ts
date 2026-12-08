import { creditChangeSchema, fieldErrors } from "../../../../lib/forms/schemas";
import { gate, json, logEvent } from "../../../../lib/forms/http";
import { hashToken } from "../../../../lib/identity/crypto";
import { pitchIdForToken, vaultAvailable } from "../../../../lib/identity/vault";
import { pitchStore } from "../../../../lib/pitch/store";
import { SITE_URL } from "../../../../lib/site-url";

export const dynamic = "force-dynamic";

/** The writer changes how they are credited, using their private link token. */
export async function POST(request: Request) {
  // No Turnstile here: the 256-bit link token is the credential, and the writer is already on a private page.
  const g = await gate(request, SITE_URL, { bucket: "credit", challenge: false, fake: () => ({ ok: true }) });
  if ("response" in g) return g.response;

  const parsed = creditChangeSchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, code: "invalid", errors: fieldErrors(parsed.error) }, 422);

  const store = pitchStore();
  if (!store || !vaultAvailable()) return json({ ok: false, code: "unavailable" }, 503);
  try {
    const pitchId = await pitchIdForToken(hashToken(parsed.data.token));
    if (!pitchId) return json({ ok: false, code: "notFound" }, 404);
    const r = await store.setCredit(pitchId, parsed.data.creditMode, parsed.data.penName);
    if (r === "locked") return json({ ok: false, code: "locked" }, 409);
    if (r === "missing") return json({ ok: false, code: "notFound" }, 404);
    return json({ ok: true });
  } catch {
    logEvent("pitch.credit_failed");
    return json({ ok: false, code: "unavailable" }, 503);
  }
}
