import { bearerToken, verifyStudioUser } from "../../../lib/auth/studio-session";
import { json, readJson, sameOrigin } from "../../../lib/forms/http";
import { canPreview, PREVIEW_COOKIE, PREVIEW_SECONDS, previewConfigured, previewTarget, sealPreview } from "../../../lib/sanity/preview";
import { SITE_URL } from "../../../lib/site-url";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request, SITE_URL)) return json({ ok: false, code: "rejected" }, 403);
  const target = previewTarget.safeParse(await readJson(request));
  if (!target.success) return json({ ok: false, code: "invalid" }, 422);
  const token = bearerToken(request.headers);
  if (!token || !canPreview((await verifyStudioUser(request.headers))?.role)) return json({ ok: false, code: "rejected" }, 403);
  if (!previewConfigured()) return json({ ok: false, code: "unavailable" }, 503);

  const response = json({ ok: true, href: "/preview" });
  response.cookies.set(PREVIEW_COOKIE, sealPreview(target.data, token), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/preview", maxAge: PREVIEW_SECONDS,
  });
  return response;
}
