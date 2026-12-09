import { describe, expect, it } from "vitest";
import { GROUPS, INSTRUMENTS, REGISTER, getInstrument, isGroupKey, registerCounts } from "../../src/lib/institution/registry";
import { SITE_TEXT_DEFAULTS } from "../../src/lib/text/defaults";
import { ABOUT_SECTIONS } from "../../src/content/about";

const STATUSES = ["adopted", "pending", "pending-legal", "draft-legal", "in-preparation"];

describe("institution registry", () => {
  it("has unique slugs that do not collide with group names", () => {
    const slugs = INSTRUMENTS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.some((s) => isGroupKey(s))).toBe(false);
  });
  it("gives every instrument a valid group, status and content", () => {
    for (const d of INSTRUMENTS) {
      expect(GROUPS).toContain(d.group);
      expect(STATUSES).toContain(d.status);
      expect(d.content.parts.length).toBeGreaterThan(0);
    }
  });
  it("only links register rows to instruments that exist", () => {
    for (const r of REGISTER) if (r.slug) expect(getInstrument(r.slug)).toBeDefined();
  });
  it("related instruments exist", () => {
    for (const d of INSTRUMENTS) for (const r of d.related) expect(getInstrument(r)).toBeDefined();
  });
  it("counts published instruments against the twelve", () => {
    const { published, total } = registerCounts();
    expect(total).toBe(12);
    expect(published).toBeGreaterThan(0);
    expect(published).toBeLessThanOrEqual(total);
  });
  it("About links point at real routes", () => {
    for (const s of ABOUT_SECTIONS) for (const l of s.links ?? []) {
      const [path] = l.href.split("#");
      const m = path.match(/^\/institution\/(.+)$/);
      if (m) expect(getInstrument(m[1]) || isGroupKey(m[1])).toBeTruthy();
    }
  });
  it("site text for the institution carries no guarantee wording", () => {
    for (const [k, v] of Object.entries(SITE_TEXT_DEFAULTS)) if (k.startsWith("institution.") || k.startsWith("about.")) expect(v).not.toMatch(/guarantee/i);
  });
});
