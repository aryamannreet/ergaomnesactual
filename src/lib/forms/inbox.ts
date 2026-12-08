import { getSettings } from "../settings/settings";

/** Where staff mail goes: an environment override, else the public mailbox set in Settings. */
export async function staffInbox(): Promise<string | null> {
  const v = (process.env.CONTACT_TO_EMAIL || (await getSettings()).contactEmail || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}
