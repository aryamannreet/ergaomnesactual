import { subscribe } from "../../../lib/email/buttondown";
import { newsletterSchema, fieldErrors } from "../../../lib/forms/schemas";
import { gate, json, logEvent } from "../../../lib/forms/http";
import { SITE_URL } from "../../../lib/site-url";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const g = await gate(request, SITE_URL, { bucket: "newsletter", challenge: true, fake: () => ({ ok: true }) });
  if ("response" in g) return g.response;

  const parsed = newsletterSchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, code: "invalid", errors: fieldErrors(parsed.error) }, 422);

  const r = await subscribe(parsed.data.email, { interest: parsed.data.interest });
  if (r !== "pending") {
    logEvent("newsletter.failed");
    return json({ ok: false, code: "unavailable" }, 503);
  }
  // Same answer whether the address is new, pending or already on the list.
  return json({ ok: true });
}
