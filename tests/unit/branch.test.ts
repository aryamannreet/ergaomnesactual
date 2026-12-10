import { describe, expect, it } from "vitest";
import { resolveBranch } from "../../src/lib/content/branch";

describe("branch classification", () => {
  it("follows the stable principal author reference", () => {
    expect(resolveBranch(undefined, "founder-id", "founder-id")).toBe("originals");
    expect(resolveBranch(undefined, "other-id", "founder-id")).toBe("publications");
    expect(resolveBranch(undefined, null, "founder-id")).toBe("publications");
    expect(resolveBranch(undefined, "founder-id", "")).toBe("publications");
  });

  it("keeps explicit decisions when the author changes", () => {
    expect(resolveBranch("publications", "founder-id", "founder-id")).toBe("publications");
    expect(resolveBranch("originals", "other-id", "founder-id")).toBe("originals");
  });
});
