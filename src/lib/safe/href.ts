/**
 * Editor-supplied links are data, not trusted markup. Allow only:
 *  - internal paths ("/writing", "/team#x")
 *  - https URLs and mailto links
 * Anything else (javascript:, data:, protocol-relative //host, http:) returns "#".
 */
export function safeHref(input: string | null | undefined): string {
  if (!input) return "#";
  const v = input.trim();
  if (v.startsWith("/") && !v.startsWith("//") && !v.includes("\\")) return v;
  try {
    const u = new URL(v);
    if (u.protocol === "https:" || u.protocol === "mailto:") return u.toString();
  } catch {
    /* fall through */
  }
  return "#";
}

export const isExternal = (href: string) => /^(https:|mailto:)/i.test(href);
