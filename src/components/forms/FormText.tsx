"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Site text for the security check, provided once by the site layout so each form needs no extra props. */
export type ChallengeText = { label: string; loading: string; failed: string; expired?: string };
const Ctx = createContext<ChallengeText>({ label: "", loading: "", failed: "", expired: "" });

export function FormText({ challenge, children }: { challenge: ChallengeText; children: ReactNode }) {
  return <Ctx.Provider value={challenge}>{children}</Ctx.Provider>;
}
export const useChallengeText = () => useContext(Ctx);
