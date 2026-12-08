export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";
/** Share cards are cached by the CDN for an hour and may be served stale for a day while refreshing. */
export const SHARE_CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } as const;
