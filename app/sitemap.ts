import type { MetadataRoute } from "next";
import { listArticles } from "../lib/articles";
import { SITE_ORIGIN } from "./layout";

// Built per request: it lists articles published through /admin, which a
// build-time copy (no database in CI) would never include.
export const dynamic = "force-dynamic";

/** Public routes, in rough order of importance. /admin is deliberately absent. */
const PAGES: [string, number][] = [
  ["", 1], ["/plans", 0.9], ["/consulting", 0.9], ["/design", 0.8],
  ["/land-planning", 0.8], ["/renderings", 0.7], ["/articles", 0.7],
  ["/speaking", 0.6], ["/resources", 0.6], ["/about", 0.6], ["/contact", 0.5],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const pages = PAGES.map(([path, priority]) => ({
    url: `${SITE_ORIGIN}${path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority,
  }));

  // Published articles only. If the database is unreachable listArticles still
  // returns the compiled archive, so the sitemap degrades rather than failing.
  let articles: MetadataRoute.Sitemap = [];
  try {
    articles = (await listArticles())
      .filter((a) => a.published)
      .map((a) => ({
        url: `${SITE_ORIGIN}/articles/${a.slug}`,
        lastModified: a.date ? new Date(a.date) : now,
        changeFrequency: "yearly" as const,
        priority: 0.6,
      }));
  } catch {
    articles = [];
  }

  return [...pages, ...articles];
}
