import { sendMail } from "../../../lib/email/resend";
import { contactSchema, fieldErrors } from "../../../lib/forms/schemas";
import { gate, json, logEvent } from "../../../lib/forms/http";
import { staffInbox } from "../../../lib/forms/inbox";
import { SITE_URL } from "../../../lib/site-url";

export const dynamic = "force-dynamic";

/** Fixed subjects: user text never reaches an email header. */
const SUBJECTS = {
  general: "Contact form: general question",
  press: "Contact form: press",
  correction: "Contact form: report an error",
  takedown: "Contact form: TAKEDOWN REQUEST",
  gallery: "Contact form: gallery submission",
} as const;

export async function POST(request: Request) {
  const g = await gate(request, SITE_URL, { bucket: "contact", challenge: true, fake: () => ({ ok: true }) });
  if ("response" in g) return g.response;

  const parsed = contactSchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, code: "invalid", errors: fieldErrors(parsed.error) }, 422);
  const v = parsed.data;

  const inbox = await staffInbox();
  if (!inbox) {
    logEvent("contact.no_inbox");
    return json({ ok: false, code: "unavailable" }, 503);
  }
  const result = await sendMail({
    to: inbox,
    replyTo: v.email,
    subject: SUBJECTS[v.topic],
    text: [`From: ${v.name} <${v.email}>`, v.about ? `About: ${v.about}` : null, "", v.message, ""].filter((l) => l !== null).join("\n"),
  });
  if (result === "failed") {
    logEvent("contact.send_failed");
    return json({ ok: false, code: "unavailable" }, 503);
  }
  return json({ ok: true });
}
