"use client";

import { Button } from "../Button";
import { CLAIM_EVENT } from "./PitchForm";

/** Selects the topic in the pitch form below. The server re-checks that the topic is still open. */
export function ClaimButton({ id, label, ariaLabel }: { id: string; label: string; ariaLabel: string }) {
  return (
    <Button kind="accent" size="s" aria-label={ariaLabel} onClick={() => window.dispatchEvent(new CustomEvent(CLAIM_EVENT, { detail: { id } }))}>
      {label}
    </Button>
  );
}
