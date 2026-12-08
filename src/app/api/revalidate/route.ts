import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { tagsForPayload } from "../../../lib/security/revalidate";
import { SIGNATURE_HEADER, verifySignature } from "../../../lib/security/webhook";

export const dynamic = "force-dynamic";

const MAX_BYTES = 100_000;
const reply = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * On-demand revalidation, called by a Sanity webhook. Signed requests only: no secret in the URL, no unsigned path.
 * Fails closed when SANITY_REVALIDATE_SECRET is not set. Logs nothing.
 */
export async function POST(request: Request) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) return reply(503, { ok: false });
  if (Number(request.headers.get("content-length") ?? "0") > MAX_BYTES) return reply(413, { ok: false });

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reply(413, { ok: false });
  if (verifySignature(raw, request.headers.get(SIGNATURE_HEADER), secret) !== "ok") return reply(401, { ok: false });

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return reply(400, { ok: false }); }

  const tags = tagsForPayload(payload);
  for (const tag of tags) revalidateTag(tag, "max");
  return reply(200, { ok: true, revalidated: tags });
}
