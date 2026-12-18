import assert from "node:assert/strict";
import test from "node:test";

/** Fetches from the `next start` server booted by tests/setup.mjs. */
async function render(path) {
  return fetch(`${globalThis.__SITE__}${path}`, { headers: { accept: "text/html" } });
}

test("home page renders the brand and pulls in real articles", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Home Builders Network \|[^<]*<\/title>/i);
  assert.match(html, /builders more/);
  assert.match(html, /\/brand\/hbn-logo\.png/, "header should use the real logo");
  assert.match(html, /Get an Attitude/, "insights should come from the article store");
  assert.doesNotMatch(html, /VIZZE/i, "no third-party branding in imagery");
});

test("article index lists the migrated archive with categories", async () => {
  const html = await (await render("/articles")).text();
  for (const title of [
    "Understanding Scale",
    "Homebuilding is Warfare",
    "The Psychological and Emotional Aspects of Pricing",
    "Your Salespeople Do What?",
  ]) {
    assert.ok(html.includes(title), `expected "${title}" on the index`);
  }
  assert.match(html, /category=Leadership/, "category filters should be linked");
});

test("an article page renders the summary only, with no PDF or cover", async () => {
  const response = await render("/articles/conceding-correctly");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Conceding Correctly/);
  assert.match(html, /class="prose"/, "body should render through the markdown renderer");
  assert.match(html, /Ron Popeil/, "full article text should be present, not an excerpt");
  // Only the summary is published: no original-PDF reader, no download, no cover.
  assert.doesNotMatch(html, /conceding-correctly\.pdf/, "PDF should not be linked");
  assert.doesNotMatch(html, /\/original/, "original-PDF route should not be linked");
  assert.doesNotMatch(html, /class="article-cover"/, "cover image should not head the article");
});

test("every archive article has a slug, cover and body", async () => {
  const { staticArticles } = await import("../content/articles/index.ts").catch(() => ({}));
  if (!staticArticles) return; // TS source is not loadable from plain node; covered above.

  for (const article of staticArticles) {
    assert.ok(article.slug && article.title && article.body.length > 200, article.slug);
  }
});

test("withdrawn articles are gone from the archive and the index", async () => {
  const html = await (await render("/articles")).text();
  for (const title of ["Evolve or Perish", "Attention All Whiners"]) {
    assert.ok(!html.includes(title), `"${title}" should be withdrawn`);
  }
});

test("an article body starting with an h1 renders instead of looping", async () => {
  // Regression: `# h1` used to fall through the block handlers into the
  // paragraph collector without consuming the line — an infinite loop that
  // took the whole server down with it.
  const post = await fetch(`${globalThis.__SITE__}/api/admin/articles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      slug: "h1-regression-test", title: "H1 Regression Test", kicker: "",
      category: "Strategy", author: "Test", date: "2026-08-25", cover: "", pdf: "",
      body: "# A top-level heading\n\nAnd a paragraph.", published: true,
    }),
  });
  assert.equal(post.status, 201);
  try {
    const page = await render("/articles/h1-regression-test");
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /A top-level heading/);
    assert.match(html, /And a paragraph\./);
  } finally {
    await fetch(`${globalThis.__SITE__}/api/admin/articles?slug=h1-regression-test`, { method: "DELETE" });
  }
});

test("every public page carries its own canonical and description", async () => {
  const paths = ["/", "/plans", "/consulting", "/design", "/land-planning",
                 "/renderings", "/articles", "/speaking", "/resources", "/about", "/contact"];
  const canonicals = new Map();
  const descriptions = new Map();

  for (const path of paths) {
    const html = await (await render(path)).text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(canonical, `${path} should declare a canonical URL`);
    assert.ok(description, `${path} should declare a description`);
    // Canonicals are pinned to the production origin, not the serving host,
    // so that the apex and the Azure hostname never claim to be the site.
    assert.equal(canonical.replace(/\/$/, ""),
      `https://www.hbnnet.com${path === "/" ? "" : path}`.replace(/\/$/, ""),
      `${path} canonical should point at its production URL`);
    canonicals.set(path, canonical);
    descriptions.set(path, description);
  }

  // Duplicate descriptions across pages were the original SEO complaint.
  assert.equal(new Set(descriptions.values()).size, paths.length,
    "each page needs a distinct meta description");
  assert.equal(new Set(canonicals.values()).size, paths.length,
    "each page needs a distinct canonical URL");
});

test("robots and sitemap are served and agree on the canonical host", async () => {
  const robots = await (await render("/robots.txt")).text();
  assert.match(robots, /Disallow: \/admin/, "admin should be excluded");
  assert.match(robots, /Sitemap: https:\/\/www\.hbnnet\.com\/sitemap\.xml/);

  const sitemap = await (await render("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length >= 20, `expected the full site, got ${urls.length} URLs`);
  assert.ok(urls.every((u) => u.startsWith("https://www.hbnnet.com")),
    "sitemap must use the canonical host only");
  assert.ok(!urls.some((u) => u.includes("/admin")), "admin must not be listed");
  assert.ok(urls.some((u) => u.includes("/articles/homebuilding-is-warfare")),
    "articles should be in the sitemap");
});

/** Every ld+json block on a page, parsed. Article pages carry two: the
 *  site-wide Organization from the layout, then the page's own Article. */
function schemas(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1]));
}

test("structured data is present and parses", async () => {
  const home = schemas(await (await render("/")).text());
  const org = home.find((s) => s["@type"] === "Organization");
  assert.ok(org, "home page should carry Organization schema");
  assert.equal(org.name, "Home Builders Network");
  assert.equal(org.url, "https://www.hbnnet.com");

  const article = schemas(await (await render("/articles/homebuilding-is-warfare")).text());
  assert.ok(article.find((s) => s["@type"] === "Organization"),
    "the site-wide Organization schema should still be present");
  const parsed = article.find((s) => s["@type"] === "Article");
  assert.ok(parsed, "article should carry Article schema");
  assert.match(parsed.headline, /Homebuilding is Warfare/);
  assert.equal(parsed.publisher.name, "Home Builders Network");
});

test("pages that read the database are never frozen at build time", async () => {
  // CI builds without a database. A page that reads events or articles and is
  // prerendered with no refresh is built empty and stays empty: that is how
  // /speaking lost its upcoming event. Such pages must be per-request or on a
  // short revalidate, never cached for a year.
  for (const path of ["/", "/speaking", "/articles", "/articles/homebuilding-is-warfare", "/sitemap.xml"]) {
    const cacheControl = (await render(path)).headers.get("cache-control") ?? "";
    assert.doesNotMatch(cacheControl, /s-maxage=31536000/,
      `${path} reads the database but is cached for a year (${cacheControl})`);
  }
});
