import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { exifNames, iptcNames, namesMismatch, normalizeName, xmpNames } from "../../src/lib/uploads/metadata-names";
import { MAX_SIDE, MAX_UPLOAD_BYTES, randomFilename, sanitizeUpload } from "../../src/lib/uploads/sanitize";

const base = () => sharp({ create: { width: 120, height: 80, channels: 3, background: { r: 200, g: 30, b: 30 } } });

async function jpegWith(exif: Record<string, Record<string, string>> = {}, xmp?: string) {
  let s = base().jpeg();
  if (Object.keys(exif).length) s = s.withExif(exif);
  if (xmp) s = s.withXmp(xmp);
  return s.toBuffer();
}

describe("metadata name extraction", () => {
  it("reads Artist and Copyright from EXIF", async () => {
    const buf = await jpegWith({ IFD0: { Artist: "Jane Doe", Copyright: "(c) Jane Doe 2025" } });
    const names = exifNames((await sharp(buf).metadata()).exif);
    expect(names).toContain("Jane Doe");
    expect(names.join("|")).toContain("Copyright".length ? "Jane Doe 2025" : "");
  });
  it("reads dc:creator and Owner from XMP", () => {
    const xmp = Buffer.from('<x:xmpmeta><rdf:RDF><rdf:Description><dc:creator><rdf:Seq><rdf:li>Sam Roe</rdf:li></rdf:Seq></dc:creator><xmpRights:Owner><rdf:Alt><rdf:li xml:lang="x-default">Owner Person</rdf:li></rdf:Alt></xmpRights:Owner></rdf:Description></rdf:RDF></x:xmpmeta>');
    expect(xmpNames(xmp)).toEqual(expect.arrayContaining(["Sam Roe", "Owner Person"]));
  });
  it("reads By-line and Credit from IPTC", () => {
    const rec = (tag: number, text: string) => Buffer.concat([Buffer.from([0x1c, 2, tag, 0, text.length]), Buffer.from(text)]);
    expect(iptcNames(Buffer.concat([rec(80, "Pat Lee"), rec(110, "Agency X"), rec(5, "ignored title")]))).toEqual(["Pat Lee", "Agency X"]);
  });
  it("ignores garbage without throwing", () => {
    expect(exifNames(Buffer.from("not exif at all"))).toEqual([]);
    expect(exifNames(undefined)).toEqual([]);
    expect(iptcNames(Buffer.from([0x1c, 2, 80, 255, 255]))).toEqual([]);
  });
  it("matches a credit name loosely but a different name never", () => {
    expect(normalizeName("© 2025 Zoë Doe")).toBe("zoedoe");
    expect(namesMismatch(["(c) Jane Doe 2025"], "Jane Doe")).toEqual([]);
    expect(namesMismatch(["Jane Doe"], "Sam Roe")).toEqual(["Jane Doe"]);
    expect(namesMismatch(["Jane Doe"], "")).toEqual(["Jane Doe"]); // anonymous credit: any name is a mismatch
    expect(namesMismatch([], "")).toEqual([]);
  });
});

describe("image sanitizing", () => {
  it("removes EXIF, XMP and the name; output is a valid image under a random name", async () => {
    const input = await jpegWith({ IFD0: { Artist: "Jane Doe", Make: "Camera Co" } }, "<x:xmpmeta><rdf:li>Jane Doe</rdf:li></x:xmpmeta>");
    expect((await sharp(input).metadata()).exif).toBeTruthy();
    const r = await sanitizeUpload(input, { creditName: "Jane Doe" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const m = await sharp(r.data).metadata();
    expect(m.exif).toBeUndefined();
    expect(m.xmp).toBeUndefined();
    expect(m.iptc).toBeUndefined();
    expect(r.data.includes(Buffer.from("Jane Doe"))).toBe(false);
    expect(r.data.includes(Buffer.from("Camera Co"))).toBe(false);
    expect(m.format).toBe("jpeg");
    expect(r.removed.exif).toBe(true);
    expect(r.filename).toMatch(/^[0-9a-f]{32}\.jpg$/);
  });
  it("refuses a file whose metadata names a different person, and shows the names", async () => {
    const input = await jpegWith({ IFD0: { Artist: "Jane Doe" } });
    expect(await sanitizeUpload(input, { creditName: "Sam Roe" })).toEqual({ ok: false, reason: "nameMismatch", names: ["Jane Doe"] });
    expect(await sanitizeUpload(input, {})).toMatchObject({ ok: false, reason: "nameMismatch" });
  });
  it("accepts a file with no names in it, even for an anonymous credit", async () => {
    expect((await sanitizeUpload(await jpegWith({ IFD0: { Make: "Camera Co" } }), {})).ok).toBe(true);
  });
  it("re-encodes PNG and WebP too, and downsizes huge images", async () => {
    const png = await base().png().toBuffer();
    const webp = await base().webp().toBuffer();
    expect(await sanitizeUpload(png)).toMatchObject({ ok: true, ext: "png" });
    expect(await sanitizeUpload(webp)).toMatchObject({ ok: true, ext: "webp" });
    const big = await sharp({ create: { width: 4000, height: 100, channels: 3, background: "#fff" } }).jpeg().toBuffer();
    const r = await sanitizeUpload(big);
    expect(r.ok && r.width).toBe(MAX_SIDE);
  });
  it("applies EXIF orientation before dropping it, so the picture does not turn", async () => {
    const rotated = await base().jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const r = await sanitizeUpload(rotated);
    expect(r.ok && [r.width, r.height]).toEqual([80, 120]);
  });
  it("refuses SVG, GIF, text, PDF, empty and oversized input by content, not by name", async () => {
    expect(await sanitizeUpload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toMatchObject({ ok: false });
    expect(await sanitizeUpload(await base().gif().toBuffer())).toMatchObject({ ok: false, reason: "unsupportedType" });
    expect(await sanitizeUpload(Buffer.from("hello"))).toMatchObject({ ok: false, reason: "unreadable" });
    expect(await sanitizeUpload(Buffer.alloc(0))).toMatchObject({ ok: false, reason: "tooLarge" });
    expect(await sanitizeUpload(Buffer.alloc(MAX_UPLOAD_BYTES + 1))).toMatchObject({ ok: false, reason: "tooLarge" });
  });
  it("refuses PDFs until PDF cleaning is installed (fails closed)", async () => {
    expect(await sanitizeUpload(Buffer.from("%PDF-1.7\n1 0 obj\n<< /Author (Jane Doe) >>\nendobj\n"))).toEqual({ ok: false, reason: "pdfUnsupported" });
  });
  it("file names are random and never derived from input", () => {
    const a = randomFilename("jpg"), b = randomFilename("jpg");
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{32}\.jpg$/);
  });
});
