import { describe, expect, it } from "vitest";
import { SITE_TEXT_DEFAULTS } from "../../src/lib/text/defaults";
import { mergeSiteText } from "../../src/lib/text/site-text";
import { getInstrument } from "../../src/lib/institution/registry";

describe("public legal copy", () => {
  it("removes internal labels from defaults and from existing editable copy", () => {
    expect(Object.values(SITE_TEXT_DEFAULTS).join(" ")).not.toContain("[NEEDS LEGAL REVIEW]");
    expect(mergeSiteText([{ key: "legal.formsNote", value: "Read the policy. [NEEDS LEGAL REVIEW]" }])["legal.formsNote"]).toBe("Read the policy.");
  });
  it("keeps unresolved privacy and contractual terms in draft", () => {
    expect(getInstrument("privacy")?.status).toBe("draft-legal");
    expect(getInstrument("agreement")?.status).toBe("draft-legal");
    expect(SITE_TEXT_DEFAULTS["pitch.rights"]).toContain("agreed separately");
  });
  it("never promises absolute secrecy", () => {
    for (const [k, v] of Object.entries(SITE_TEXT_DEFAULTS)) expect(/(completely|totally|100%|absolutely) (anonymous|secret|confidential|safe)|guarantee/i.test(v), k).toBe(false);
  });
});
