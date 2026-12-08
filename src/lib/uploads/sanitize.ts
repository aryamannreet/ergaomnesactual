import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { metadataNames, namesMismatch } from "./metadata-names";

/**
 * Upload sanitizing (CLAUDE.md: re-encode images, strip metadata, reject a different name, no real names in file names).
 *
 * Images are DECODED AND RE-ENCODED from pixels. sharp writes no EXIF, XMP, IPTC, GPS, thumbnail, comment or ICC
 * block unless asked to, so nothing from the original file survives. Orientation is applied first so the picture
 * does not rotate. Only JPEG, PNG and WebP pass (no SVG, GIF, HEIC, TIFF, AVIF).
 * Names found in the original metadata are checked against the credit name before the copy is made.
 *
 * PDFs: NOT supported yet and refused. Cleaning a PDF safely needs a PDF library (pdf-lib is on the approved
 * list but is not installed); scanning raw bytes is not reliable because modern PDFs compress their metadata.
 * Fail closed until it is installed (SECURITY.md).
 */
export const MAX_UPLOAD_BYTES = 4_000_000; // Vercel's request body limit is 4.5 MB
export const MAX_PIXELS = 50_000_000;
export const MAX_SIDE = 3200;

export type SanitizeFailure = "tooLarge" | "unsupportedType" | "unreadable" | "nameMismatch" | "pdfUnsupported";
export type SanitizeResult =
  | { ok: true; data: Buffer; contentType: string; ext: string; filename: string; removed: { exif: boolean; xmp: boolean; iptc: boolean; icc: boolean }; width: number; height: number }
  | { ok: false; reason: SanitizeFailure; /** Names found in the metadata, only on nameMismatch, for the uploader to see. */ names?: string[] };

const FORMATS: Record<string, { ext: string; contentType: string }> = {
  jpeg: { ext: "jpg", contentType: "image/jpeg" },
  png: { ext: "png", contentType: "image/png" },
  webp: { ext: "webp", contentType: "image/webp" },
};

/** Random, content-free name. The uploader's file name is never used or stored. */
export const randomFilename = (ext: string) => `${randomBytes(16).toString("hex")}.${ext}`;

const isPdf = (b: Buffer) => b.subarray(0, 5).toString("latin1") === "%PDF-";

export async function sanitizeUpload(input: Buffer, opts: { creditName?: string } = {}): Promise<SanitizeResult> {
  if (input.length === 0 || input.length > MAX_UPLOAD_BYTES) return { ok: false, reason: "tooLarge" };
  if (isPdf(input)) return { ok: false, reason: "pdfUnsupported" };
  try {
    // Trust the bytes, never the declared type or extension.
    const probe = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" });
    const meta = await probe.metadata();
    const fmt = meta.format ? FORMATS[meta.format] : undefined;
    if (!fmt) return { ok: false, reason: "unsupportedType" };
    if ((meta.pages ?? 1) > 1) return { ok: false, reason: "unsupportedType" }; // animated

    const names = metadataNames(meta);
    const bad = namesMismatch(names, opts.creditName);
    if (bad.length) return { ok: false, reason: "nameMismatch", names: bad };

    const pipeline = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb");
    const out = meta.format === "jpeg" ? pipeline.jpeg({ quality: 88, mozjpeg: true }) : meta.format === "png" ? pipeline.png({ compressionLevel: 9 }) : pipeline.webp({ quality: 88 });
    const { data, info } = await out.toBuffer({ resolveWithObject: true });
    return {
      ok: true, data, contentType: fmt.contentType, ext: fmt.ext, filename: randomFilename(fmt.ext), width: info.width, height: info.height,
      removed: { exif: Boolean(meta.exif), xmp: Boolean(meta.xmp), iptc: Boolean(meta.iptc), icc: Boolean(meta.icc) },
    };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
