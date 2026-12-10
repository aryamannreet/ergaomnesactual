import { defineArrayMember, defineField, defineType } from "sanity";

/** Editor-visible pitch. Name and email are NOT here: they go to the identity vault (Stage 4/5). */
export const pitch = defineType({
  name: "pitch", title: "Pitch", type: "document",
  fields: [
    defineField({ name: "pitchId", title: "Pitch id", type: "string", readOnly: true, description: "Opaque id that links this record to the vault." }),
    defineField({ name: "creditMode", title: "Credit", type: "string", options: { list: ["real", "pen", "anonymous"] } }),
    defineField({ name: "penName", title: "Pen name", type: "string" }),
    defineField({ name: "track", title: "Track", type: "string", options: { list: [{ title: "First piece", value: "first-piece" }, { title: "Regular", value: "regular" }, { title: "Paper", value: "paper" }, { title: "Creative contribution", value: "creative" }] } }),
    defineField({ name: "branch", title: "Branch", type: "string", readOnly: true, initialValue: "publications" }),
    defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }] }),
    defineField({ name: "workingTitle", title: "Working title", type: "string" }),
    defineField({ name: "pitchText", title: "Pitch", type: "text", rows: 6, validation: (Rule) => Rule.max(900) }),
    defineField({ name: "rightsConfirmed", title: "Rights confirmed", type: "boolean" }),
    defineField({ name: "workSampleUrl", title: "Work sample", type: "url" }),
    defineField({ name: "licencePreference", title: "Licence preference", type: "string" }),
    defineField({ name: "status", title: "Status", type: "string", options: { list: ["received", "in-review", "accepted", "declined", "draft-due", "editing", "scheduled", "published", "withdrawn"] }, initialValue: "received" }),
    defineField({ name: "assignedEditor", title: "Assigned editor (Studio user id)", type: "string" }),
    defineField({ name: "mentor", title: "Mentor", type: "reference", to: [{ type: "person" }] }),
    defineField({ name: "draftDue", title: "Draft due", type: "date" }),
    defineField({ name: "receivedAt", title: "Received", type: "datetime", readOnly: true }),
    defineField({ name: "lastReplyAt", title: "Last reply", type: "datetime" }),
    defineField({ name: "creditChangedAt", title: "Credit last changed", type: "datetime", readOnly: true }),
    defineField({ name: "internalNotes", title: "Internal notes", type: "text", rows: 4, description: "Never put a real name, email or phone number here." }),
  ],
  preview: { select: { title: "workingTitle", subtitle: "status" } },
});

export const wantedTopic = defineType({
  name: "wantedTopic", title: "Wanted topic", type: "document",
  fields: [
    defineField({ name: "title", title: "Topic", type: "string", validation: (Rule) => Rule.required() }),
    defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }] }),
    defineField({ name: "length", title: "Length", type: "string" }),
    defineField({ name: "deadline", title: "Deadline", type: "date" }),
    defineField({ name: "claimedByPitchId", title: "Claimed by (pitch id)", type: "string", readOnly: true }),
    defineField({ name: "claimExpiresAt", title: "Claim expires", type: "datetime", readOnly: true }),
    defineField({ name: "active", title: "Open", type: "boolean", initialValue: true }),
  ],
  preview: { select: { title: "title", subtitle: "deadline" } },
});

export const galleryItem = defineType({
  name: "galleryItem", title: "Gallery item", type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string" }),
    defineField({ name: "file", title: "Image", type: "image", options: { hotspot: true }, validation: (Rule) => Rule.required() }),
    defineField({ name: "form", title: "Form", type: "string", options: { list: ["photography", "poster", "zine", "illustration", "video", "document"] } }),
    defineField({ name: "treatment", title: "Look", type: "string", options: { list: ["mono", "halftone", "red", "mark"] }, initialValue: "mono" }),
    defineField({ name: "credit", title: "Credit", type: "string", description: "Or: Anonymous, at their request.", validation: (Rule) => Rule.required() }),
    defineField({ name: "place", title: "Place", type: "string" }),
    defineField({ name: "date", title: "Date", type: "date" }),
    defineField({ name: "caption", title: "Caption (2 to 3 factual sentences)", type: "text", rows: 3 }),
    defineField({ name: "alt", title: "Alt text", type: "string", validation: (Rule) => Rule.required() }),
    defineField({ name: "licence", title: "Licence", type: "string" }),
    defineField({ name: "licenceLimits", title: "Licence limits", type: "string" }),
    defineField({
      name: "consent", title: "Consent and safety checks", type: "object",
      fields: [
        defineField({ name: "identifiableConfirmed", title: "Anyone identifiable has agreed", type: "boolean", initialValue: false }),
        defineField({ name: "facesBlurred", title: "Faces blurred where needed", type: "boolean", initialValue: false }),
        defineField({ name: "minorsGuardianConsentDocumented", title: "Guardian consent documented for any minor", type: "boolean", initialValue: false }),
        defineField({ name: "atRiskReviewed", title: "Checked that nobody at risk can be identified", type: "boolean", initialValue: false }),
      ],
    }),
    defineField({ name: "verificationNote", title: "Verification note", type: "text", rows: 2, description: "How the team checked where and when this was made.", validation: (Rule) => Rule.custom((v, ctx) => (ctx.document?.status === "published" && !v ? "A verification note is required to publish." : true)) }),
    defineField({ name: "metadataStripped", title: "Metadata stripped", type: "boolean", readOnly: true, description: "Set by the upload pipeline (Stage 5)." }),
    defineField({ name: "status", title: "Stage", type: "string", options: { list: ["submitted", "checklist-confirmed", "editor-review", "caption-written", "treatment-applied", "scheduled", "published"] }, initialValue: "submitted" }),
    defineField({ name: "reviewedBy", title: "Reviewed by (Studio user id)", type: "string" }),
    defineField({ name: "secondReader", title: "Second reader (Studio user id)", type: "string", validation: (Rule) => Rule.custom((v, ctx) => (v && v === (ctx.document as { reviewedBy?: string })?.reviewedBy ? "The second reader must be a different person." : true)) }),
    defineField({ name: "relatedArticles", title: "Related articles", type: "array", of: [defineArrayMember({ type: "reference", to: [{ type: "article" }] })] }),
    defineField({ name: "takedownHold", title: "Takedown hold (hides immediately)", type: "boolean", initialValue: false }),
  ],
  preview: { select: { title: "title", subtitle: "status", media: "file" } },
});

export const correctionRequest = defineType({
  name: "correctionRequest", title: "Correction request", type: "document",
  fields: [
    defineField({ name: "target", title: "About", type: "reference", to: [{ type: "article" }, { type: "paper" }] }),
    defineField({ name: "details", title: "What is wrong", type: "text", rows: 5 }),
    defineField({ name: "status", title: "Status", type: "string", options: { list: ["received", "checking", "corrected", "declined"] }, initialValue: "received" }),
    defineField({ name: "resolution", title: "Resolution", type: "text", rows: 3 }),
    defineField({ name: "resolvedNotice", title: "Correction notice", type: "reference", to: [{ type: "notice" }] }),
    defineField({ name: "receivedAt", title: "Received", type: "datetime", readOnly: true }),
  ],
  preview: { select: { title: "details", subtitle: "status" } },
});
