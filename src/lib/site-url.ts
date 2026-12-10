/** Public base URL, used for canonical links and "cite this" lines. Set NEXT_PUBLIC_SITE_URL in the environment. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ergaomnes.aryamannreet.in").replace(/\/+$/, "");
export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
