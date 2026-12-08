/**
 * Pull person-like strings out of image metadata (EXIF, XMP, IPTC) so an upload that carries someone's name
 * can be refused or reviewed BEFORE the metadata is thrown away. Small, dependency-free parsers; they read only
 * the tags that normally hold a name (artist, author, creator, credit, copyright, owner). Anything unreadable is
 * ignored: the file is re-encoded without metadata regardless (see sanitize.ts), so this is a safety net, not the control.
 */
const clip = (s: string) => s.replace(/\0/g, "").replace(/\s+/g, " ").trim().slice(0, 200);

function tiffStart(buf: Buffer): number {
  for (let i = 0; i < Math.min(buf.length - 4, 32); i++) {
    const a = buf.subarray(i, i + 4).toString("latin1");
    if (a === "II*\0" || a === "MM\0*") return i;
  }
  return -1;
}

/** IFD0 ascii/unicode tags: Artist 0x013B, Copyright 0x8298, XPAuthor 0x9C9D; Exif IFD: CameraOwnerName 0xA430. */
export function exifNames(exif: Buffer | undefined): string[] {
  if (!exif) return [];
  const base = tiffStart(exif);
  if (base < 0) return [];
  const le = exif.toString("latin1", base, base + 2) === "II";
  const u16 = (o: number) => (le ? exif.readUInt16LE(o) : exif.readUInt16BE(o));
  const u32 = (o: number) => (le ? exif.readUInt32LE(o) : exif.readUInt32BE(o));
  const out: string[] = [];
  const WANT = new Set([0x013b, 0x8298, 0x9c9d, 0xa430]);
  const seen = new Set<number>();
  const readIfd = (rel: number) => {
    const off = base + rel;
    if (seen.has(off) || off < 0 || off + 2 > exif.length) return;
    seen.add(off);
    const n = Math.min(u16(off), 256);
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > exif.length) return;
      const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
      if (tag === 0x8769) { readIfd(u32(e + 8)); continue; }
      if (!WANT.has(tag) || count === 0 || count > 1024) continue;
      const size = count * (type === 3 ? 2 : 1);
      const at = size <= 4 ? e + 8 : base + u32(e + 8);
      if (at + size > exif.length) continue;
      const raw = exif.subarray(at, at + size);
      out.push(clip(tag === 0x9c9d ? raw.toString("utf16le") : raw.toString("utf8")));
    }
  };
  readIfd(u32(base + 4));
  return out.filter(Boolean);
}

export function xmpNames(xmp: Buffer | undefined): string[] {
  if (!xmp) return [];
  const s = xmp.toString("utf8");
  const out: string[] = [];
  for (const m of s.matchAll(/<(?:dc:creator|dc:rights|xmpRights:Owner|photoshop:Credit)[^>]*>([\s\S]*?)<\/(?:dc:creator|dc:rights|xmpRights:Owner|photoshop:Credit)>/g)) {
    const inner = m[1];
    const items = [...inner.matchAll(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/g)].map((x) => x[1]);
    for (const t of items.length ? items : [inner.replace(/<[^>]+>/g, "")]) out.push(clip(t));
  }
  for (const m of s.matchAll(/(?:photoshop:Credit|xmpRights:Owner|tiff:Artist)="([^"]*)"/g)) out.push(clip(m[1]));
  return out.filter(Boolean);
}

/** IPTC-IIM records: By-line (2:80), Credit (2:110), Copyright notice (2:116). Record header is 0x1C, record, tag, length16. */
export function iptcNames(iptc: Buffer | undefined): string[] {
  if (!iptc) return [];
  const out: string[] = [];
  for (let i = 0; i + 5 <= iptc.length; i++) {
    if (iptc[i] !== 0x1c || iptc[i + 1] !== 2) continue;
    const tag = iptc[i + 2];
    const len = iptc.readUInt16BE(i + 3);
    if ((tag === 80 || tag === 110 || tag === 116) && len > 0 && i + 5 + len <= iptc.length) {
      out.push(clip(iptc.toString("utf8", i + 5, i + 5 + len)));
      i += 4 + len;
    }
  }
  return out.filter(Boolean);
}

export const metadataNames = (m: { exif?: Buffer; xmp?: Buffer; iptc?: Buffer }): string[] => [...new Set([...exifNames(m.exif), ...xmpNames(m.xmp), ...iptcNames(m.iptc)])];

/** Letters only, lower case, accents removed: "© 2024 Zoë Doe" and "zoe doe" compare equal. */
export const normalizeName = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]/gu, "");

/**
 * A metadata name is acceptable only if it matches the name the file is being credited to.
 * With no credit name (anonymous, or unknown) ANY name in the metadata is a mismatch.
 */
export function namesMismatch(found: string[], creditName: string | undefined): string[] {
  const credit = normalizeName(creditName ?? "");
  return found.filter((f) => {
    const n = normalizeName(f);
    if (n.length < 2) return false;
    if (!credit) return true;
    return !(n.includes(credit) || credit.includes(n));
  });
}
