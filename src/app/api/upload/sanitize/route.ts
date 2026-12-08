import { NextResponse } from "next/server";
import { json, logEvent, sameOrigin } from "../../../../lib/forms/http";
import { checkRateLimit } from "../../../../lib/security/ratelimit";
import { SITE_URL } from "../../../../lib/site-url";
import { MAX_UPLOAD_BYTES, sanitizeUpload } from "../../../../lib/uploads/sanitize";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Used by the Studio's upload picker (sanity/plugins/clean-upload.tsx). Takes an image, returns a re-encoded copy
 * with every metadata block removed and a random file name. It stores nothing and logs nothing; the Studio then
 * uploads the CLEAN copy to Sanity with its own signed-in session.
 * Same-origin only, rate limited, size capped, type decided from the bytes.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request, SITE_URL)) return json({ ok: false, code: "rejected" }, 403);
  const rl = await checkRateLimit("sanitize", request.headers);
  if (!rl.ok) return json({ ok: false, code: rl.reason === "limited" ? "rateLimited" : "unavailable" }, rl.reason === "limited" ? 429 : 503);
  if (Number(request.headers.get("content-length") ?? "0") > MAX_UPLOAD_BYTES + 20_000) return NextResponse.json({ ok: false, code: "tooLarge" }, { status: 413, headers: { "Cache-Control": "no-store" } });

  let form: FormData;
  try { form = await request.formData(); } catch { return json({ ok: false, code: "rejected" }, 400); }
  const file = form.get("file");
  const credit = form.get("creditName");
  if (!(file instanceof File)) return json({ ok: false, code: "invalid" }, 422);

  const r = await sanitizeUpload(Buffer.from(await file.arrayBuffer()), { creditName: typeof credit === "string" ? credit.slice(0, 200) : undefined });
  if (!r.ok) {
    const status = r.reason === "tooLarge" ? 413 : r.reason === "nameMismatch" ? 409 : 422;
    // Names are returned only to the signed-in uploader who just supplied the file; never logged.
    return NextResponse.json({ ok: false, code: r.reason, names: r.names }, { status, headers: { "Cache-Control": "no-store" } });
  }
  logEvent("upload.sanitized");
  return new NextResponse(new Uint8Array(r.data), {
    status: 200,
    headers: {
      "Content-Type": r.contentType, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      "X-Eo-Filename": r.filename, "X-Eo-Removed": Object.entries(r.removed).filter(([, v]) => v).map(([k]) => k).join(","),
    },
  });
}
