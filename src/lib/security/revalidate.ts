import { QUERIES } from "../content/queries";

/**
 * Which cache tags a changed document can invalidate. The tag is the document type, and only types that
 * some public query actually uses are accepted, so a signed-but-odd payload cannot invalidate arbitrary tags.
 */
const EXTRA_TAGS = ["siteText", "settings", "collection", "creativeWork", "medium"];
export const ALLOWED_TAGS: ReadonlySet<string> = new Set([...Object.values(QUERIES).flatMap((q) => [...q.tags]), ...EXTRA_TAGS]);

/** The webhook projection should be `{_type}` or `{_type, _id}`. Anything else is ignored, never trusted. */
export function tagsForPayload(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];
  const t = (payload as { _type?: unknown })._type;
  return typeof t === "string" && ALLOWED_TAGS.has(t) ? [t] : [];
}
