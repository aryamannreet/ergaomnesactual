import { describe, expect, it } from "vitest";
import { safeHref } from "../../src/lib/safe/href";

describe("safeHref", () => {
  it("allows internal paths, https and mailto", () => {
    expect(safeHref("/writing")).toBe("/writing");
    expect(safeHref("https://example.org/a")).toBe("https://example.org/a");
    expect(safeHref("mailto:hello@example.org")).toBe("mailto:hello@example.org");
  });
  it.each(["javascript:alert(1)", "data:text/html,x", "//evil.example", "http://example.org", "/\\evil", "", "  "])("blocks %j", (v) => {
    expect(safeHref(v)).toBe("#");
  });
  it("handles null", () => expect(safeHref(null)).toBe("#"));
});
