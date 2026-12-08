import type { BylineRaw, PersonDTO } from "../content/types";

/**
 * Credit-mode resolution. The ONLY place bylines become display data.
 * Anonymous means: no person, no link, no bio, whatever the record contains.
 * Pen and real names share one public Person profile; neither reveals the vault.
 */
export type Credit = { kind: "person"; person: PersonDTO; role?: string; mode: "real" | "pen" } | { kind: "anonymous" };

export function personFromRaw(p: BylineRaw["person"]): PersonDTO | null {
  if (!p) return null;
  return { ...p, photo: (p.photo as PersonDTO["photo"]) ?? null };
}

export function resolveBylines(raw: BylineRaw[]): Credit[] {
  return raw.map((b): Credit => {
    if (b.creditMode === "anonymous") return { kind: "anonymous" };
    const person = personFromRaw(b.person);
    // A named credit with no readable profile, or without recorded consent for the name, shows as anonymous.
    if (!person || !person.nameConsent) return { kind: "anonymous" };
    return { kind: "person", person, role: b.role, mode: b.creditMode };
  });
}

/** Plain-text names for citations and metadata. Anonymous pieces use the site text label supplied by the caller. */
export function creditNames(credits: Credit[], anonymousLabel: string): string[] {
  return credits.map((c) => (c.kind === "person" ? c.person.displayName : anonymousLabel));
}

/** Only pen and real profiles get an author page; anonymous never. */
export const authorHref = (c: Credit) => (c.kind === "person" && c.person.slug ? `/author/${c.person.slug}` : null);
