import { revalidateTag } from "next/cache";
import { getSections } from "../../../lib/content/repo";
import { sendMail } from "../../../lib/email/resend";
import { fieldErrors, pitchSchema } from "../../../lib/forms/schemas";
import { gate, json, logEvent } from "../../../lib/forms/http";
import { staffInbox } from "../../../lib/forms/inbox";
import { hashToken, newPitchId, newToken } from "../../../lib/identity/crypto";
import { removeIdentity, storeIdentity, vaultAvailable } from "../../../lib/identity/vault";
import { pitchStore } from "../../../lib/pitch/store";
import { SITE_URL } from "../../../lib/site-url";
import { getSettings } from "../../../lib/settings/settings";
import { getText } from "../../../lib/text/site-text";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const g = await gate(request, SITE_URL, { bucket: "pitch", challenge: true });
  if ("response" in g) return g.response;

  const parsed = pitchSchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, code: "invalid", errors: fieldErrors(parsed.error) }, 422);
  const input = parsed.data;

  const store = pitchStore();
  if (!store || !vaultAvailable()) return json({ ok: false, code: "unavailable" }, 503);

  const [settings, t, sections] = await Promise.all([getSettings(), getText(), getSections()]);
  const sectionId = sections.some((s) => s._id === input.sectionId) ? input.sectionId : undefined;
  if (input.sectionId && !sectionId) return json({ ok: false, code: "invalid", errors: { sectionId: "choose" } }, 422);
  const claimDays = settings.writeForUs.claimDays ?? Number(t("pitch.claimDays"));

  const pitchId = newPitchId();
  const token = newToken();
  try {
    await storeIdentity({ pitchId, name: input.name, email: input.email, tokenHash: hashToken(token) });
    await store.create({
      pitchId, creditMode: input.creditMode, penName: input.penName, track: input.track, sectionId,
      workingTitle: input.workingTitle, pitchText: input.pitchText, rightsConfirmed: true, workSampleUrl: input.workSampleUrl, licencePreference: input.licencePreference,
    });
  } catch {
    logEvent("pitch.store_failed");
    await Promise.allSettled([removeIdentity(pitchId), store.remove(pitchId)]);
    return json({ ok: false, code: "unavailable" }, 503);
  }

  if (input.topicId) {
    const claimed = await store.claimTopic(input.topicId, pitchId, new Date(Date.now() + claimDays * 86_400_000)).catch(() => false);
    if (!claimed) {
      await Promise.allSettled([removeIdentity(pitchId), store.remove(pitchId)]);
      return json({ ok: false, code: "topicTaken", errors: { topicId: "choose" } }, 409);
    }
    revalidateTag("wantedTopic", "max");
  }

  const statusPath = `/pitch/status/${token}`;
  // Acknowledgement to the writer (their own address, their own private link). Failure is not fatal:
  // the success screen shows the link as well.
  const mail = await sendMail({
    to: input.email,
    subject: t("pitch.successHeading"),
    text: `${t("pitch.successText", { days: settings.writeForUs.responseTimeDays ?? t("pitch.responseDays") })}\n\n${SITE_URL}${statusPath}\n`,
  });
  // Staff notice carries only the opaque id and the track: no name, email or pitch text.
  const inbox = await staffInbox();
  if (inbox) await sendMail({ to: inbox, subject: "New pitch received", text: `A new pitch arrived (${pitchId}, track: ${input.track}). Open the Pitches list in the Studio.\n` });

  return json({ ok: true, statusPath, mailed: mail === "sent" });
}
