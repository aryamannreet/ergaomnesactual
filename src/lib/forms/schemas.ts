import { z } from "zod";

/**
 * Server-side validation for every public form. Pure module (no I/O) so it is unit-tested.
 * Errors are returned as CODES; the client maps codes to Site text, so no message is hard-coded.
 */
export const ERROR_CODES = ["required", "email", "tooShort", "tooLong", "tooManyWords", "choose", "consent", "penName"] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const PITCH_MAX_WORDS = 100;
export const PITCH_MIN_WORDS = 10;
export const CONTACT_MAX_CHARS = 3000;
export const CREDIT_MODES = ["real", "pen", "anonymous"] as const;
export const TRACKS = ["first-piece", "regular", "paper", "creative"] as const;
export const LICENCE_PREFERENCES = ["discuss", "non-exclusive", "cc-by", "cc-by-sa"] as const;
export const CONTACT_TOPICS = ["general", "press", "correction", "takedown", "gallery"] as const;

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;

/** Normalize and strip control and bidi-override characters. Keeps newlines when `multiline`. */
export function clean(input: unknown, multiline = false): string {
  if (typeof input !== "string") return "";
  let s = input.normalize("NFC").replace(CONTROL, "");
  s = multiline ? s.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim();
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/;
const looksLikeEmailOrPhone = (s: string) => /@/.test(s) || /\+?\d[\d\s().-]{7,}\d/.test(s);

const text = (min: number, max: number, multiline = false) =>
  z.preprocess((v) => clean(v, multiline), z.string().min(1, "required").min(min, "tooShort").max(max, "tooLong"));
const optionalText = (max: number) =>
  z.preprocess((v) => clean(v), z.string().max(max, "tooLong")).optional().transform((v) => v || undefined);
const email = z.preprocess((v) => clean(v).toLowerCase(), z.string().min(1, "required").max(254, "tooLong").regex(EMAIL, "email"));
const consent = z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean().refine((v) => v === true, "consent"));
const oneOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (typeof v === "string" ? v : ""), z.string().min(1, "required").refine((v) => (values as readonly string[]).includes(v), "choose")) as unknown as z.ZodType<T[number]>;
/** Honeypot: any value means a bot. Not an error to the sender; the route fakes success. */
const honeypot = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string()).optional().transform((v) => v ?? "");
/** Opaque ids from the CMS: letters, digits, dot, dash, underscore. */
const idField = z.preprocess((v) => clean(v), z.string().max(128).regex(/^[A-Za-z0-9._-]*$/, "choose")).optional().transform((v) => v || undefined);

export const pitchSchema = z
  .object({
    name: text(2, 100),
    email,
    track: oneOf(TRACKS),
    sectionId: idField,
    topicId: idField,
    creditMode: oneOf(CREDIT_MODES),
    penName: optionalText(60),
    workingTitle: text(3, 140),
    pitchText: text(1, 900, true),
    workSampleUrl: optionalText(500).refine((value) => !value || URL.canParse(value) && new URL(value).protocol === "https:", "choose"),
    licencePreference: oneOf(LICENCE_PREFERENCES).optional(),
    rights: consent,
    consent,
    website_url: honeypot,
  })
  .superRefine((v, ctx) => {
    if (v.creditMode === "pen") {
      if (!v.penName) ctx.addIssue({ code: "custom", path: ["penName"], message: "required" });
      else if (looksLikeEmailOrPhone(v.penName) || v.penName.length < 2) ctx.addIssue({ code: "custom", path: ["penName"], message: "penName" });
    }
    const words = wordCount(v.pitchText);
    if (words > PITCH_MAX_WORDS) ctx.addIssue({ code: "custom", path: ["pitchText"], message: "tooManyWords" });
    else if (words < PITCH_MIN_WORDS) ctx.addIssue({ code: "custom", path: ["pitchText"], message: "tooShort" });
  })
  .transform((v) => ({ ...v, penName: v.creditMode === "pen" ? v.penName : undefined }));
export type PitchInput = z.output<typeof pitchSchema>;

/** The status-link token: 32 random bytes as base64url (43 chars). */
export const tokenField = z.preprocess((v) => (typeof v === "string" ? v.trim() : ""), z.string().regex(/^[A-Za-z0-9_-]{43}$/, "required"));

export const creditChangeSchema = z
  .object({ token: tokenField, creditMode: oneOf(CREDIT_MODES), penName: optionalText(60), website_url: honeypot })
  .superRefine((v, ctx) => {
    if (v.creditMode === "pen") {
      if (!v.penName) ctx.addIssue({ code: "custom", path: ["penName"], message: "required" });
      else if (looksLikeEmailOrPhone(v.penName) || v.penName.length < 2) ctx.addIssue({ code: "custom", path: ["penName"], message: "penName" });
    }
  })
  .transform((v) => ({ ...v, penName: v.creditMode === "pen" ? v.penName : undefined }));

export const NEWSLETTER_INTERESTS = ["originals", "publications", "both"] as const;
export type NewsletterInterest = (typeof NEWSLETTER_INTERESTS)[number];
export const newsletterSchema = z.object({ email, interest: oneOf(NEWSLETTER_INTERESTS), consent, website_url: honeypot });

export const contactSchema = z
  .object({
    name: text(2, 100),
    email,
    topic: oneOf(CONTACT_TOPICS),
    about: optionalText(300),
    message: text(10, CONTACT_MAX_CHARS, true),
    consent,
    checklist: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()).optional().transform((v) => v === true),
    website_url: honeypot,
  })
  .superRefine((v, ctx) => {
    if (v.topic === "gallery" && !v.checklist) ctx.addIssue({ code: "custom", path: ["checklist"], message: "consent" });
    if (v.about && !/^(https:\/\/|\/)/.test(v.about)) ctx.addIssue({ code: "custom", path: ["about"], message: "choose" });
  });
export type ContactInput = z.output<typeof contactSchema>;

/** Flatten a ZodError into { field: code }, first issue per field. Unknown messages become "required". */
export function fieldErrors(error: z.ZodError): Record<string, ErrorCode> {
  const out: Record<string, ErrorCode> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (key in out) continue;
    const code = (ERROR_CODES as readonly string[]).includes(issue.message) ? (issue.message as ErrorCode) : "required";
    out[key] = code;
  }
  return out;
}
