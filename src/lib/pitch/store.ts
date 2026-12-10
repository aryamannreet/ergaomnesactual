import { sampleMode } from "../content/source";
import { devMem } from "./dev-state";
import { writeClient, writeConfigured } from "../sanity/write";
import type { NewPitch, PitchView } from "./types";
import { CREDIT_LOCKED } from "./types";

/**
 * Pitch records live in the CMS as DRAFT documents only (id "drafts.pitch-<id>"), so they are never
 * returned by the public, token-less API. Studio removes the Publish action for this type (sanity/actions.ts).
 * Name and email are NOT here: they are in the identity vault.
 */
export interface PitchStore {
  create(p: NewPitch): Promise<void>;
  get(pitchId: string): Promise<PitchView | null>;
  setCredit(pitchId: string, mode: PitchView["creditMode"], penName?: string): Promise<"ok" | "locked" | "missing">;
  /** Claim an open wanted topic for a pitch. Returns false when it is no longer open. */
  claimTopic(topicId: string, pitchId: string, until: Date): Promise<boolean>;
  remove(pitchId: string): Promise<void>;
}

const docId = (pitchId: string) => `drafts.pitch-${pitchId}`;

const sanityStore: PitchStore = {
  async create(p) {
    await writeClient().create({
      _id: docId(p.pitchId), _type: "pitch", pitchId: p.pitchId, creditMode: p.creditMode, penName: p.penName,
      track: p.track, workingTitle: p.workingTitle, pitchText: p.pitchText, rightsConfirmed: p.rightsConfirmed,
      workSampleUrl: p.workSampleUrl, licencePreference: p.licencePreference,
      branch: "publications", status: "received", receivedAt: new Date().toISOString(),
      ...(p.sectionId ? { section: { _type: "reference", _ref: p.sectionId } } : {}),
    });
  },
  async get(pitchId) {
    const r = await writeClient().fetch<(Omit<PitchView, "section"> & { section?: string | null }) | null>(
      `*[_id == $id][0]{ status, track, workingTitle, creditMode, penName, "section": section->name, draftDue, receivedAt }`,
      { id: docId(pitchId) },
    );
    return r ? { ...r, section: r.section ?? undefined } : null;
  },
  async setCredit(pitchId, mode, penName) {
    const c = writeClient();
    const cur = await c.fetch<{ status?: string } | null>(`*[_id == $id][0]{ status }`, { id: docId(pitchId) });
    if (!cur) return "missing";
    if (CREDIT_LOCKED.includes((cur.status ?? "received") as never)) return "locked";
    await c.patch(docId(pitchId)).set({ creditMode: mode, penName: penName ?? "", creditChangedAt: new Date().toISOString() }).commit();
    return "ok";
  },
  async claimTopic(topicId, pitchId, until) {
    const c = writeClient();
    const t = await c.fetch<{ _rev: string; claimedByPitchId?: string; claimExpiresAt?: string; active?: boolean } | null>(
      `*[_id == $id && _type == "wantedTopic"][0]{ _rev, claimedByPitchId, claimExpiresAt, active }`, { id: topicId },
    );
    if (!t || t.active === false) return false;
    if (t.claimedByPitchId && t.claimExpiresAt && new Date(t.claimExpiresAt) > new Date()) return false;
    try {
      // ifRevisionId makes two simultaneous claims fail for the second writer.
      await c.patch(topicId).ifRevisionId(t._rev).set({ claimedByPitchId: pitchId, claimExpiresAt: until.toISOString() }).commit();
      return true;
    } catch {
      return false;
    }
  },
  async remove(pitchId) {
    await writeClient().delete(docId(pitchId));
  },
};

/* ---- Dev-only in-memory store, used when no CMS is configured outside production ---- */
const mem = devMem;

const memoryStore: PitchStore = {
  async create(p) {
    mem().pitches.set(p.pitchId, { status: "received", track: p.track, workingTitle: p.workingTitle, creditMode: p.creditMode, penName: p.penName, receivedAt: new Date().toISOString() });
  },
  async get(id) { return mem().pitches.get(id) ?? null; },
  async setCredit(id, mode, penName) {
    const cur = mem().pitches.get(id);
    if (!cur) return "missing";
    if (CREDIT_LOCKED.includes(cur.status)) return "locked";
    mem().pitches.set(id, { ...cur, creditMode: mode, penName });
    return "ok";
  },
  async claimTopic(topicId, pitchId, until) {
    const m = mem();
    const c = m.claims.get(topicId);
    if (c && c.until > Date.now()) return false;
    m.claims.set(topicId, { pitchId, until: until.getTime() });
    return true;
  },
  async remove(id) { mem().pitches.delete(id); },
};

/** The real store, the dev memory store, or null when the site cannot accept pitches. */
export function pitchStore(): PitchStore | null {
  if (writeConfigured()) return sanityStore;
  if (sampleMode) return memoryStore;
  return null;
}
