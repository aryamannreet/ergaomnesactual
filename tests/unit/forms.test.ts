import { describe, expect, it } from "vitest";
import { clean, contactSchema, creditChangeSchema, fieldErrors, newsletterSchema, pitchSchema, wordCount } from "../../src/lib/forms/schemas";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const pitch = (over: Record<string, unknown> = {}) => ({
  name: "A Writer", email: "Writer@Example.org", track: "first-piece", creditMode: "real", workingTitle: "On the duty to prosecute",
  pitchText: words(40), rights: true, consent: true, ...over,
});

describe("pitch validation", () => {
  it("accepts a valid pitch and normalizes the email", () => {
    const r = pitchSchema.safeParse(pitch());
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("writer@example.org");
  });
  it("rejects each missing or bad field with a code", () => {
    const r = pitchSchema.safeParse(pitch({ name: "", email: "nope", track: "x", rights: false, consent: false, workingTitle: "" }));
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error);
      expect(e.name).toBe("required");
      expect(e.email).toBe("email");
      expect(e.track).toBe("choose");
      expect(e.rights).toBe("consent");
      expect(e.consent).toBe("consent");
    }
  });
  it("enforces the 100-word limit and a minimum", () => {
    const over = pitchSchema.safeParse(pitch({ pitchText: words(101) }));
    expect(over.success).toBe(false);
    if (!over.success) expect(fieldErrors(over.error).pitchText).toBe("tooManyWords");
    expect(pitchSchema.safeParse(pitch({ pitchText: words(100) })).success).toBe(true);
    expect(pitchSchema.safeParse(pitch({ pitchText: words(3) })).success).toBe(false);
  });
  it("requires a pen name only for pen credit, and never an email or phone as a pen name", () => {
    expect(pitchSchema.safeParse(pitch({ creditMode: "pen" })).success).toBe(false);
    expect(pitchSchema.safeParse(pitch({ creditMode: "pen", penName: "me@example.org" })).success).toBe(false);
    expect(pitchSchema.safeParse(pitch({ creditMode: "pen", penName: "+44 7700 900123" })).success).toBe(false);
    expect(pitchSchema.safeParse(pitch({ creditMode: "pen", penName: "Lex Nova" })).success).toBe(true);
  });
  it("drops a pen name when the credit is not pen, so nothing stale is stored", () => {
    const r = pitchSchema.safeParse(pitch({ creditMode: "anonymous", penName: "Lex Nova" }));
    expect(r.success && r.data.penName).toBeFalsy();
  });
  it("rejects an unknown credit mode and ids with odd characters", () => {
    expect(pitchSchema.safeParse(pitch({ creditMode: "secret" })).success).toBe(false);
    expect(pitchSchema.safeParse(pitch({ topicId: "a b; drop" })).success).toBe(false);
  });
  it("rejects non-string input without throwing", () => {
    expect(pitchSchema.safeParse({ name: { $ne: 1 }, email: ["a"], pitchText: 5 }).success).toBe(false);
  });
});

describe("clean", () => {
  it("removes control and bidi override characters and collapses whitespace", () => {
    expect(clean("a\u0000b‮c   d")).toBe("abc d");
    expect(clean("line1\r\n\r\n\r\n\r\nline2", true)).toBe("line1\n\nline2");
  });
  it("counts words", () => {
    expect(wordCount("  one  two\nthree ")).toBe(3);
    expect(wordCount("")).toBe(0);
  });
});

describe("credit change", () => {
  const token = "A".repeat(43);
  it("needs a well-formed token", () => {
    expect(creditChangeSchema.safeParse({ token: "short", creditMode: "real" }).success).toBe(false);
    expect(creditChangeSchema.safeParse({ token, creditMode: "anonymous" }).success).toBe(true);
    expect(creditChangeSchema.safeParse({ token, creditMode: "pen" }).success).toBe(false);
  });
});

describe("newsletter and contact", () => {
  it("newsletter needs a valid email and consent", () => {
    expect(newsletterSchema.safeParse({ email: "a@b.co", interest: "both", consent: true }).success).toBe(true);
    expect(newsletterSchema.safeParse({ email: "a@b.co", interest: "originals", consent: false }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b.co", consent: true }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b", interest: "publications", consent: true }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b.co\nBcc: x@y.z", interest: "both", consent: true }).success).toBe(false);
  });
  const contact = (o: Record<string, unknown> = {}) => ({ name: "Reader", email: "r@example.org", topic: "general", message: "Hello there, a question.", consent: true, ...o });
  it("contact validates topic, message length and consent", () => {
    expect(contactSchema.safeParse(contact()).success).toBe(true);
    expect(contactSchema.safeParse(contact({ topic: "spam" })).success).toBe(false);
    expect(contactSchema.safeParse(contact({ message: "x".repeat(3001) })).success).toBe(false);
    expect(contactSchema.safeParse(contact({ consent: false })).success).toBe(false);
  });
  it("gallery submissions need the checklist and about must be a path or https link", () => {
    expect(contactSchema.safeParse(contact({ topic: "gallery" })).success).toBe(false);
    expect(contactSchema.safeParse(contact({ topic: "gallery", checklist: true })).success).toBe(true);
    expect(contactSchema.safeParse(contact({ about: "javascript:alert(1)" })).success).toBe(false);
    expect(contactSchema.safeParse(contact({ about: "/writing/x" })).success).toBe(true);
  });
});
