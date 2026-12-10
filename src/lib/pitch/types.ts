export const PITCH_STEPS = ["received", "in-review", "accepted", "draft-due", "editing", "scheduled", "published"] as const;
export type PitchStep = (typeof PITCH_STEPS)[number];
export type PitchStatus = PitchStep | "declined" | "withdrawn";

/** What the writer may see about their own pitch. No name, email, editor or internal notes. */
export type PitchView = {
  status: PitchStatus;
  track: string;
  workingTitle: string;
  creditMode: "real" | "pen" | "anonymous";
  penName?: string;
  section?: string;
  draftDue?: string;
  receivedAt?: string;
};

export type NewPitch = {
  pitchId: string;
  creditMode: PitchView["creditMode"];
  penName?: string;
  track: string;
  sectionId?: string;
  workingTitle: string;
  pitchText: string;
  rightsConfirmed: boolean;
  workSampleUrl?: string;
  licencePreference?: string;
};

export const CREDIT_LOCKED: PitchStatus[] = ["scheduled", "published", "withdrawn"];
