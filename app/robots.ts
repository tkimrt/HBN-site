import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "./layout";

/**
 * Admin and its API are password-gated, but keeping them out of robots.txt
 * stops crawlers wasting requests on a login redirect.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
