import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { SITE_TEXT_DEFAULTS } from "../../src/lib/text/defaults";
import { makeText, mergeSiteText } from "../../src/lib/text/site-text";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|ts)$/.test(p) ? [p] : [];
  });
}

describe("site text", () => {
  it("every default is a non-empty plain string", () => {
    for (const [k, v] of Object.entries(SITE_TEXT_DEFAULTS)) {
      expect(v.trim(), k).not.toBe("");
      expect(/[<>]/.test(v), k).toBe(false);
    }
  });
  it("never calls contributors volunteers", () => {
    for (const v of Object.values(SITE_TEXT_DEFAULTS)) expect(/volunteer/i.test(v)).toBe(false);
  });
  it("CMS records override defaults; unknown keys and empty values are ignored", () => {
    const d = mergeSiteText([
      { key: "ticker.pause", value: "Stop" },
      { key: "nope.unknown", value: "x" },
      { key: "ticker.play", value: "   " },
    ]);
    expect(d["ticker.pause"]).toBe("Stop");
    expect(d["ticker.play"]).toBe(SITE_TEXT_DEFAULTS["ticker.play"]);
    expect("nope.unknown" in d).toBe(false);
  });
  it("survives malformed CMS data", () => {
    expect(mergeSiteText({ bad: true })["ticker.pause"]).toBe(SITE_TEXT_DEFAULTS["ticker.pause"]);
  });
  it("substitutes placeholders", () => {
    const t = makeText(mergeSiteText([]));
    expect(t("footer.copyright", { year: 2026, siteName: "Erga Omnes" })).toBe("© 2026 Erga Omnes. Individual works are subject to their respective licences.");
  });
  it("every t('key') used in src exists in the defaults", () => {
    const used = new Set<string>();
    for (const f of walk("src")) {
      for (const m of readFileSync(f, "utf8").matchAll(/\bt\(\s*"([\w.]+)"/g)) used.add(m[1]);
    }
    expect(used.size).toBeGreaterThan(0);
    for (const k of used) expect(k in SITE_TEXT_DEFAULTS, k).toBe(true);
  });
});
