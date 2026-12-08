import { renderOg, SHARE_CACHE } from "../../../lib/seo/og";
import { getSettings } from "../../../lib/settings/settings";

export const revalidate = 3600;

/** Default share card for every page that does not have its own. Stable address: /og */
export async function GET() {
  const s = await getSettings();
  return renderOg({ siteName: s.siteName, title: s.tagline || s.siteName }, SHARE_CACHE);
}
