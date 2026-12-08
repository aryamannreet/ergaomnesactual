import { describe, expect, it } from "vitest";
import { SITE_TEXT_DEFAULTS } from "../../src/lib/text/defaults";

/** Legal wording is never invented: every consent, privacy and anonymity line carries the marker until a qualified person replaces it. */
describe("legal placeholders", () => {
  const MUST_MARK = ["pitch.credit.note", "pitch.rights", "pitch.consent", "pitch.privacyLine", "newsletter.consent", "newsletter.privacy", "contact.consent", "legal.formsNote"] as const;
  it("marks every legal line NEEDS LEGAL REVIEW", () => {
    for (const k of MUST_MARK) expect(SITE_TEXT_DEFAULTS[k], k).toContain("[NEEDS LEGAL REVIEW]");
  });
  it("never promises absolute secrecy", () => {
    for (const [k, v] of Object.entries(SITE_TEXT_DEFAULTS)) expect(/(completely|totally|100%|absolutely) (anonymous|secret|confidential|safe)|guarantee/i.test(v), k).toBe(false);
  });
});
