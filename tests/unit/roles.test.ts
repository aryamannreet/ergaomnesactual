import { describe, expect, it } from "vitest";
import { can, canMoveTo, resolveRole, ROLES } from "../../src/lib/auth/roles";

describe("permission matrix", () => {
  it("has five roles", () => expect(ROLES).toHaveLength(5));
  it("denies unknown or missing roles", () => {
    expect(can(null, "read", "article")).toBe(false);
    // @ts-expect-error invalid role on purpose
    expect(can("owner", "read", "article")).toBe(false);
  });
  it("only admin and editor-in-chief publish", () => {
    expect(can("admin", "publish", "article")).toBe(true);
    expect(can("editor-in-chief", "publish", "article")).toBe(true);
    expect(can("editor", "publish", "article")).toBe(false);
    expect(can("fact-checker", "publish", "article")).toBe(false);
    expect(can("contributor", "publish", "article")).toBe(false);
  });
  it("only admin manages users", () => {
    expect(can("admin", "edit", "users")).toBe(true);
    expect(can("editor-in-chief", "edit", "users")).toBe(false);
  });
  it("identity is limited to admin and editor-in-chief", () => {
    expect(can("admin", "read", "identity")).toBe(true);
    expect(can("editor-in-chief", "read", "identity")).toBe(true);
    for (const r of ["editor", "fact-checker", "contributor"] as const) expect(can(r, "read", "identity")).toBe(false);
  });
  it("contributors edit only their own drafts", () => {
    expect(can("contributor", "edit", "article", { ownerId: "u1", callerId: "u1" })).toBe(true);
    expect(can("contributor", "edit", "article", { ownerId: "u1", callerId: "u2" })).toBe(false);
    expect(can("contributor", "edit", "article")).toBe(false);
  });
  it("editors can edit site text but not settings", () => {
    expect(can("editor", "edit", "siteText")).toBe(true);
    expect(can("editor", "edit", "settings")).toBe(false);
  });
});

describe("workflow transitions", () => {
  it("editor stops at ready", () => {
    expect(canMoveTo("editor", "fact-check", "ready")).toBe(true);
    expect(canMoveTo("editor", "ready", "published")).toBe(false);
    expect(canMoveTo("editor", "ready", "scheduled")).toBe(false);
  });
  it("fact-checker only moves fact-check to ready", () => {
    expect(canMoveTo("fact-checker", "fact-check", "ready")).toBe(true);
    expect(canMoveTo("fact-checker", "draft", "ready")).toBe(false);
  });
  it("contributor cannot move anything; EIC can publish", () => {
    expect(canMoveTo("contributor", "draft", "in-edit")).toBe(false);
    expect(canMoveTo("editor-in-chief", "ready", "published")).toBe(true);
  });
});

describe("resolveRole", () => {
  it("defaults to least privilege", () => {
    expect(resolveRole(undefined)).toBe("contributor");
    expect(resolveRole(["viewer"])).toBe("contributor");
  });
  it("maps Sanity roles", () => {
    expect(resolveRole(["administrator"])).toBe("admin");
    expect(resolveRole(["editor-in-chief", "editor"])).toBe("editor-in-chief");
  });
});
