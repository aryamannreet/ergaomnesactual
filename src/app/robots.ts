import type { MetadataRoute } from "next";
import { absoluteUrl } from "../lib/site-url";

/**
 * robots.txt is a request to well-behaved crawlers, not a security control. The private areas also send
 * `X-Robots-Tag: noindex` and are protected by their own checks (see SECURITY.md).
 * AI-training crawlers are not blocked here: that is an editorial decision for the owner (see DEPLOY.md).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/studio", "/api/", "/pitch/", "/preview/", "/kitchen-sink"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
