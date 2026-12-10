import { createClient } from "next-sanity";
import { z } from "zod";
import { verifyStudioUser } from "../auth/studio-session";
import { openEncryptedValue, sealEncryptedValue } from "../security/envelope";
import { FOUNDER_AUTHOR_ID } from "../content/branch";
import { sanityEnv } from "./env";

export const PREVIEW_COOKIE = "eo-preview";
export const PREVIEW_SECONDS = 300;
export const previewTarget = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,127}$/),
  type: z.enum(["article", "paper", "creativeWork", "collection", "settings"]),
}).refine((target) => target.type !== "settings" || target.id === "settings");
type Target = z.infer<typeof previewTarget>;
const sessionSchema = z.object({ target: previewTarget, token: z.string().max(2048), expires: z.number() });
export type PreviewScope = { id: string; type: Target["type"]; fetch: (projection: string) => Promise<unknown> };

const key = () => Buffer.from(process.env.SANITY_PREVIEW_KEY ?? "", "base64");
export const previewConfigured = () => key().length === 32;
export const canPreview = (role?: string) => role === "admin" || role === "editor-in-chief";

export function sealPreview(target: Target, token: string) {
  return sealEncryptedValue(JSON.stringify({ target, token, expires: Date.now() + PREVIEW_SECONDS * 1000 }), key());
}

export async function openPreview(cookie?: string): Promise<PreviewScope | null> {
  if (!cookie || !previewConfigured()) return null;
  try {
    const { target, token, expires } = sessionSchema.parse(JSON.parse(openEncryptedValue(cookie, key())));
    if (Date.now() >= expires) return null;
    const user = await verifyStudioUser(new Headers({ authorization: `Bearer ${token}` }));
    if (!canPreview(user?.role)) return null;
    const client = createClient({ ...sanityEnv, token, useCdn: false, perspective: "drafts" });
    return {
      ...target,
      fetch: (projection) => {
        const query = `*[_id == $id && _type == $type][0]${projection}`;
        return client.fetch<unknown>(query, {
          ...target, id: target.id.replace(/^drafts\./, ""), ...(query.includes("$founder") ? { founder: FOUNDER_AUTHOR_ID } : {}),
        }, { cache: "no-store" });
      },
    };
  } catch {
    return null;
  }
}
