import { expect, test, type Page, type APIRequestContext } from "@playwright/test";

/**
 * Smoke test for every page that exists. "Smoke" means: it loads, it has the basic structure, nothing is broken or
 * leaking. It is not a visual or full behaviour test.
 *
 * Pages that depend on content (articles, papers, authors, custom pages) are discovered from /sitemap.xml, so the
 * suite works with the sample content in development and with real content on a deployed site.
 */

const STATIC_PAGES: [string, string][] = [
  ["Home", "/"],
  ["Originals", "/originals"],
  ["Publications", "/publications"],
  ["Collections", "/collections"],
  ["Search", "/search"],
  ["Writing, articles tab", "/writing"],
  ["Writing, papers tab", "/writing?tab=papers"],
  ["Team", "/team"],
  ["Gallery", "/gallery"],
  ["Write for us", "/write-for-us"],
  ["Contact", "/contact"],
  ["Newsletter", "/newsletter"],
  ["Glossary", "/glossary"],
  ["About", "/about"],
  ["Institution directory", "/institution"],
  ["Institution, founding", "/institution/founding"],
  ["Institution, publishing", "/institution/publishing"],
  ["Institution, legal", "/institution/legal"],
  ["Manifesto", "/institution/manifesto"],
  ["Privacy policy", "/institution/privacy"],
];

/** Third-party noise that is expected when the machine is offline or the bot challenge is not configured. */
const IGNORED_CONSOLE = [/challenges\.cloudflare\.com/i, /turnstile/i, /Failed to load resource.*(cloudflare|sanity)/i, /Download the React DevTools/i];

type Problems = string[];
function watch(page: Page): Problems {
  const problems: Problems = [];
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (!IGNORED_CONSOLE.some((r) => r.test(text))) problems.push(`console error: ${text}`);
  });
  page.on("response", (r) => {
    const url = new URL(r.url());
    if (url.origin === new URL(page.url() === "about:blank" ? r.url() : page.url()).origin && r.status() >= 400 && !url.pathname.startsWith("/_next/webpack-hmr")) {
      problems.push(`HTTP ${r.status()} for ${url.pathname}`);
    }
  });
  return problems;
}

async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

async function expectPageBasics(page: Page, path: string) {
  const problems = watch(page);
  const res = await page.goto(path);
  expect(res?.status(), `${path} status`).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", /^[a-z]{2}/);
  expect((await page.title()).trim().length, `${path} has a title`).toBeGreaterThan(0);
  await expect(page.locator("main#main"), `${path} main landmark`).toHaveCount(1);
  await expect(page.locator("h1"), `${path} has exactly one h1`).toHaveCount(1);
  expect(await page.locator("img:not([alt])").count(), `${path} images without alt`).toBe(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${path} horizontal scroll`).toBeLessThanOrEqual(1);
  const csp = res?.headers()["content-security-policy"] ?? "";
  expect(csp, `${path} CSP`).toContain("frame-ancestors 'none'");
  expect(problems, `${path} problems`).toEqual([]);
}

test.describe("pages", () => {
  for (const [name, path] of STATIC_PAGES) {
    test(`${name} (${path}) loads with the basic structure`, async ({ page }) => {
      await expectPageBasics(page, path);
    });
  }

  test("every page in the sitemap loads (articles, papers, authors, custom pages)", async ({ page, request }) => {
    test.setTimeout(300_000);
    const paths = (await sitemapPaths(request)).filter((p) => !STATIC_PAGES.some(([, s]) => s.split("?")[0] === p));
    test.skip(paths.length === 0, "No content pages in the sitemap yet (empty site).");
    for (const p of paths) await test.step(p, () => expectPageBasics(page, p));
  });

  test("an address that does not exist returns 404", async ({ request }) => {
    for (const p of ["/this-page-does-not-exist", "/writing/this-piece-does-not-exist", "/papers/this-paper-does-not-exist", "/author/nobody-here"]) {
      expect((await request.get(p)).status(), p).toBe(404);
    }
  });

  test("a made-up private status address is not cached and not indexable", async ({ request }) => {
    const res = await request.get("/pitch/status/not-a-real-token-0000000000000000000000");
    expect(res.headers()["cache-control"] ?? "").toMatch(/no-store/);
    expect(res.headers()["x-robots-tag"] ?? "").toMatch(/noindex/);
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
  });
});

test.describe("structure and accessibility", () => {
  test("the skip link is the first thing keyboard users reach and it works", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("keyboard focus is clearly visible", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const width = await page.evaluate(() => parseFloat(getComputedStyle(document.activeElement as Element).outlineWidth || "0"));
    expect(width).toBeGreaterThanOrEqual(3);
  });

  test("the theme can be switched to Night and back", async ({ page }) => {
    await page.goto("/");
    const night = page.getByRole("radio", { name: "Night" }).or(page.getByRole("button", { name: "Night" })).first();
    await night.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const concrete = page.getByRole("radio", { name: "Concrete" }).or(page.getByRole("button", { name: "Concrete" })).first();
    await concrete.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("the contribution form offers the three ways to be credited", async ({ page }) => {
    await page.goto("/publications/contribute");
    const radios = page.locator('input[type="radio"][name="creditMode"]');
    await expect(radios).toHaveCount(3);
  });
});

test.describe("search and sharing files", () => {
  test("robots.txt points to the sitemap and keeps private areas out", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
    for (const p of ["/studio", "/api/", "/pitch/"]) expect(text).toContain(`Disallow: ${p}`);
  });

  test("the sitemap is valid, absolute and contains no private addresses", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/xml/);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(5);
    for (const l of locs) expect(l).toMatch(/^https?:\/\//);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.join("\n")).not.toMatch(/\/(studio|api|pitch|preview|kitchen-sink)(\/|$)/);
  });

  test("the RSS feed is well formed, lists articles only and carries no email address", async ({ request }) => {
    const res = await request.get("/feed.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/rss\+xml/);
    const xml = await res.text();
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i);
    const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => new URL(m[1]).pathname);
    for (const l of links) expect(l, "feed items are articles").toMatch(/^\/writing\/[^/]+$/);
    // The feed and the page head both advertise it.
    const home = await (await request.get("/")).text();
    expect(home).toMatch(/<link rel="alternate" type="application\/rss\+xml"[^>]*href="[^"]*\/feed\.xml"/);
  });

  test("the default share card is a 1200 x 630 PNG", async ({ request }) => {
    const res = await request.get("/og");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    const body = await res.body();
    expect(body.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
  });
});

test.describe("articles and papers: structured data and share cards", () => {
  async function jsonLdOf(page: Page) {
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    return JSON.parse(raw ?? "{}") as Record<string, unknown>;
  }

  test("each article has valid JSON-LD, a canonical link and a working share card", async ({ page, request }) => {
    test.setTimeout(300_000);
    const articles = (await sitemapPaths(request)).filter((p) => /^\/writing\/[^/]+$/.test(p));
    test.skip(articles.length === 0, "No published articles yet.");
    for (const path of articles.slice(0, 8)) {
      await test.step(path, async () => {
        await page.goto(path);
        const ld = await jsonLdOf(page);
        expect(ld["@type"], path).toBe("Article");
        expect(ld.headline, path).toBe((await page.locator("h1").first().innerText()).trim());
        expect(ld.datePublished, path).toBeTruthy();
        const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
        expect(canonical, path).toMatch(new RegExp(`${path}$`));
        const og = await page.locator('meta[property="og:image"]').getAttribute("content");
        expect(og, path).toMatch(new RegExp(`${path}/og$`));
        const card = await request.get(new URL(og!).pathname);
        expect(card.status(), `${path} share card`).toBe(200);
        expect(card.headers()["content-type"]).toBe("image/png");
        expect(await page.locator('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
      });
    }
  });

  test("an anonymous article names the publisher, never a person, in JSON-LD, feed and page", async ({ page, request }) => {
    const slug = "sample-reading-a-resolution"; // anonymous sample piece; only exists with sample content
    const paths = await sitemapPaths(request);
    test.skip(!paths.includes(`/writing/${slug}`), "Anonymous sample article is not present (real content).");
    await page.goto(`/writing/${slug}`);
    const ld = await jsonLdOf(page);
    expect((ld.author as { "@type": string })["@type"]).toBe("Organization");
    expect(JSON.stringify(ld)).not.toContain("/author/");
    const feed = await (await request.get("/feed.xml")).text();
    const item = /<item>[\s\S]*?sample-reading-a-resolution[\s\S]*?<\/item>/.exec(feed)?.[0] ?? "";
    expect(item).toContain("<dc:creator>Anonymous contributor</dc:creator>");
    expect(await page.locator('a[href^="/author/"]').count()).toBe(0);
  });

  test("each published paper has ScholarlyArticle JSON-LD", async ({ page, request }) => {
    test.setTimeout(180_000);
    const papers = (await sitemapPaths(request)).filter((p) => /^\/papers\/[^/]+$/.test(p));
    test.skip(papers.length === 0, "No published papers yet.");
    for (const path of papers.slice(0, 5)) {
      await page.goto(path);
      expect((await jsonLdOf(page))["@type"], path).toBe("ScholarlyArticle");
      expect((await request.get(`${path}/og`)).status(), `${path} share card`).toBe(200);
    }
  });

  test("the home page declares the organisation and the site", async ({ page }) => {
    await page.goto("/");
    const ld = await jsonLdOf(page);
    const types = ((ld["@graph"] as { "@type": string }[]) ?? []).map((n) => n["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
  });
});

test.describe("publication rework", () => {
  test("the 404 page uses the site layout and editable Site text", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.locator("main#main")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("private previews require a session and are not indexable or cacheable", async ({ request }) => {
    const preview = await request.get("/preview");
    expect(preview.status()).toBe(404);
    expect(preview.headers()["x-robots-tag"]).toContain("noindex");
    expect(preview.headers()["cache-control"]).toContain("no-store");
  });

  test("search can filter published work by branch and format", async ({ page }) => {
    await page.goto("/search");
    await page.getByLabel("Branch or collection").selectOption("Publications");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/branch=Publications/);
    await expect(page.getByRole("heading", { name: /results?$/ })).toBeVisible();
  });

  test("a local contribution is persisted and appears in the private tracker", async ({ page, baseURL }) => {
    test.skip(process.env.E2E_LOCAL_PITCH !== "1" || new URL(baseURL!).hostname !== "127.0.0.1", "Requires a local development vault and no email credentials.");
    await page.goto("/publications/contribute");
    const form = page.locator("#pitch form");
    await form.locator('[name="name"]').fill("Synthetic Contributor");
    await form.locator('[name="email"]').fill("synthetic-creative@example.invalid");
    await form.locator('[name="track"]').selectOption("creative");
    await form.locator('[name="workingTitle"]').fill("Development-only creative submission");
    await form.locator('[name="pitchText"]').fill("A synthetic proposal to verify the contribution workflow using locally generated data.");
    await form.locator('[name="rights"]').check();
    await form.locator('[name="consent"]').check();
    await form.getByRole("button", { name: "Send pitch" }).click();
    await page.getByRole("link", { name: "Open your pitch tracker" }).click();
    await expect(page.getByText("Development-only creative submission")).toBeVisible();
    await expect(page.getByText("synthetic-creative@example.invalid")).toHaveCount(0);
  });
});
