// Renders README.md through GitHub's own Markdown API (same sanitizer as
// github.com), serves the generated assets locally, and checks the result in
// dark/light at the README column widths github.com uses. Run `just build` first.
//
// The harness follows the profile page (github.com/kandotrun), measured live:
// - README column: 846 px in wide windows, 766 px in a ~1200 px window (laptops,
//   half of a 1920 px screen), 311 px on an iPhone. The article carries the
//   profile's `f5` class, which sets 14 px text (github-markdown-css alone is 16 px).
// - Assets come back with raw.githubusercontent.com's CSP and nosniff headers.
// - The API's "gfm" mode renders soft line breaks as <br>, like comments;
//   github.com's README rendering does not, so the README must not contain any.
// playwright.config.ts runs every test in Chromium and WebKit (Safari, iOS).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { FeedSnapshot } from "../src/contract/schema";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

const ROOT = process.cwd();
const ORIGIN = "https://readme.test";
const MARKDOWN_CSS = "https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.8.1/github-markdown.min.css";
const BG = { dark: "#0d1117", light: "#ffffff" } as const;
const RAW_HEADERS = {
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "x-content-type-options": "nosniff",
};
const { zenn } = FeedSnapshot.parse(JSON.parse(readFileSync("data/snapshot/feeds.json", "utf8")));
const otherArticles = zenn.filter(item => ![
  "https://zenn.dev/nixo/articles/0487364330a3bf", "https://zenn.dev/fp16/articles/aa48dcae23974e",
].includes(item.url));
const BUBBLES = otherArticles.length ? 45 : 44;
const LABELS = 48 + otherArticles.length;
const GENERATED_PICTURES = BUBBLES + LABELS + 3 /* game clips */ + 5 /* agent and project demos */;

const WIDTHS = [
  { label: "desktop", column: 846, viewport: { width: 1440, height: 900 } },
  { label: "mid", column: 766, viewport: { width: 1200, height: 900 } },
  { label: "phone", column: 311, viewport: { width: 393, height: 852 } },
] as const;

function token(): string {
  return process.env.GITHUB_TOKEN || execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
}

let html = "";

test.beforeAll(async () => {
  // For offline previews, use HTML rendered locally from this README by cmark-gfm.
  if (process.env.PROFILE_PREVIEW_HTML) {
    html = await readFile(process.env.PROFILE_PREVIEW_HTML, "utf8");
    return;
  }
  const text = await readFile(join(ROOT, "README.md"), "utf8");
  const res = await fetch("https://api.github.com/markdown", {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, Accept: "application/vnd.github+json" },
    body: JSON.stringify({ text, mode: "gfm", context: "kandotrun/kandotrun" }),
  });
  expect(res.ok, `markdown API ${res.status}`).toBe(true);
  html = await res.text();
});

async function open(page: Page, scheme: "dark" | "light", column: number) {
  await page.emulateMedia({ colorScheme: scheme });
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path === "/") {
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${MARKDOWN_CSS}">
<style>*,*::before,*::after{box-sizing:border-box} body{margin:0;background:${BG[scheme]}} .markdown-body{box-sizing:content-box;max-width:${column}px;margin:0 auto;padding:24px 16px} .f5{font-size:14px!important}</style></head>
<body><article class="markdown-body entry-content container-lg f5">${html}</article></body></html>`,
      });
    }
    const file = join(ROOT, path);
    if (!file.startsWith(join(ROOT, "assets"))) return route.fulfill({ status: 404 });
    const body = await readFile(file).catch(() => null);
    if (!body) return route.fulfill({ status: 404 });
    const contentType = path.endsWith(".svg") ? "image/svg+xml" : "image/webp";
    return route.fulfill({ body, headers: { "content-type": contentType, ...RAW_HEADERS } });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => [...document.images].every((img) => img.complete));
}


test("rendered HTML retains every theme-aware <picture>", () => {
  const sources = html.match(/<source media="\(prefers-color-scheme: dark\)" srcset="assets\/generated\/chat-[a-f0-9]{16}-dark\.svg#[^"]+">/g) ?? [];
  expect(sources.length).toBe(GENERATED_PICTURES);
  expect(html).not.toContain("<script");
});

test("only explicit attachment separators", () => {
  const breaks = html.match(/<br(?![^>]*clear)[^>]*>/g) ?? [];
  expect(breaks.length).toBeGreaterThan(0);
  expect(html).not.toMatch(/<details|<h[1-6]|align="center"/);
});

for (const scheme of ["dark", "light"] as const) {
  for (const { label, column, viewport } of WIDTHS) {
    test(`${scheme} ${label}: every image loads and the right theme is shown`, async ({ page }, info) => {
      await page.setViewportSize(viewport);
      await open(page, scheme, column);

      const images = await page.$$eval("img", (imgs) =>
        imgs.map((img) => ({ src: img.currentSrc || img.src, ok: img.complete && img.naturalWidth > 0 })),
      );
      const broken = images.filter((img) => !img.ok).map((img) => img.src);
      expect(broken, "broken images").toEqual([]);

      const local = images.filter((img) => img.src.startsWith(`${ORIGIN}/assets/generated/`));
      expect(local.length).toBe(GENERATED_PICTURES);
      for (const img of local) expect(new URL(img.src).pathname.endsWith(`-${scheme}.svg`), img.src).toBe(true);

      expect(new Set(images.map(img => new URL(img.src).pathname)).size).toBe(1);
      // Chromium can report the first cached fragment (#hello) on currentSrc
      // for the entire shared sheet. Verify each actual picture candidate.
      const ids = await page.locator("article picture").evaluateAll(pictures => pictures.map(picture =>
        [...new Set([...picture.querySelectorAll("img, source")].map(node =>
          (node.getAttribute("srcset") ?? node.getAttribute("src"))?.split("#")[1]))].join(",")));
      expect(ids.slice(4, 10)).toEqual(["url0", "linux", "boot", "e2b", "browser", "residential"]);
      expect(ids.slice(10, 15)).toEqual(["example", "sales", "relay", "url1", "mail"]);
      expect(ids.slice(18, 22)).toEqual(["url3", "trace", "search", "agents"]);
      expect(ids.slice(25, 29)).toEqual(["holidays", "rag", "url7", "lina"]);
      expect(ids.indexOf("personal")).toBeGreaterThan(ids.indexOf("devices"));
      expect(ids.indexOf("personal")).toBeLessThan(ids.indexOf("speech"));
      expect(ids).not.toContain("review");
      expect(await page.locator("a[href*='zenn.dev/'][href*='/articles/']:visible").count()).toBe(otherArticles.length + 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(await page.locator("a:not(:visible)").count()).toBe(0);
      const overflow = await page.$$eval("article img", (imgs) => {
        const right = document.querySelector("article")?.getBoundingClientRect().right ?? 0;
        // GitHub adds 20 px of right padding to left-aligned images.
        return imgs.filter((img) => img.getBoundingClientRect().right - parseFloat(getComputedStyle(img).paddingRight) > right + 1).map((img) => img.getAttribute("src"));
      });
      expect(overflow, "images wider than the column").toEqual([]);

      // Verify left-aligned iMessage layout (no centering) and tight intra-group spacing.
      const alignment = await page.evaluate(() => {
        const article = document.querySelector("article")!;
        const padLeft = parseFloat(getComputedStyle(article).paddingLeft);
        const contentLeft = article.getBoundingClientRect().left + padLeft;
        const rect = (id: string) => document.querySelector(`img[src$="#${id}"]`)!.getBoundingClientRect();
        const checked = ["hello", "work", "platform", "stack", "url0", "linux", "boot", "e2b", "browser", "residential", "sales", "holidays", "devices", "personal", "opening"];
        const offsets = checked.map(id => ({ id, dx: Math.round(rect(id).left - contentLeft) }));
        const intraGap = Math.round(rect("work").top - rect("hello").bottom);
        const e2bIntraGap = Math.round(rect("boot").top - rect("linux").bottom);
        const interGap = Math.round(rect("url0").top - rect("stack").bottom);
        return { offsets, intraGap, e2bIntraGap, interGap };
      });
      for (const { id, dx } of alignment.offsets) {
        expect(Math.abs(dx), `${id} left offset`).toBeLessThanOrEqual(2);
      }
      expect(alignment.intraGap, "intra-group bubble gap").toBeLessThanOrEqual(8);
      expect(alignment.e2bIntraGap, "E2B intra-group bubble gap").toBeLessThanOrEqual(8);
      expect(alignment.interGap, "inter-group gap larger than intra-group").toBeGreaterThan(alignment.intraGap);

      // Let the animations play a little so the screenshot shows a composed frame.
      await page.waitForTimeout(1_000);
      await page.screenshot({ path: `.preview/e2e/readme-${info.project.name}-${scheme}-${label}.png`, fullPage: true });
    });
  }
}

for (const scheme of ["dark", "light"] as const) {
  test(`${scheme}: compact agent demos keep the same sheet and fit narrow screens`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await open(page, scheme, 372);
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      await page.emulateMedia({ reducedMotion });
      for (const width of [320, 375, 393, 480]) {
        await page.setViewportSize({ width, height: 844 });
        await page.locator("article").evaluate((article, w) => {
          article.style.maxWidth = Math.min(w - 82, 372) + "px";
        }, width);
        const suffix = (reducedMotion === "reduce" ? "-still" : "") + `-${scheme}.svg`;
        const diagrams = page.locator('img[src$="#sales"], img[src$="#holidays"], img[src$="#e2b"], img[src$="#trace"], img[src$="#mail"]');
        await expect(diagrams).toHaveCount(5);
        await expect.poll(() => diagrams.evaluateAll((nodes, suffix) => nodes.every(node => {
          const img = node as HTMLImageElement;
          const height = /#(sales|holidays)$/.test(img.src) ? 338 : /#e2b$/.test(img.src) ? 236 : 202;
          const extra = img.height - img.width * height / 380;
          return img.complete && new URL(img.currentSrc).pathname.endsWith(suffix)
            && img.width > 230 && extra >= -1 && extra <= 40;
        }), suffix)).toBe(true);
      }
    }
  });

  test(`phone: ${scheme} stills and direct links`, async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, scheme, 311);
    const images = await page.locator("article img").evaluateAll(nodes =>
      nodes.map(node => new URL((node as HTMLImageElement).currentSrc).pathname));
    expect(images).toHaveLength(GENERATED_PICTURES);
    expect(images.every(path => new RegExp(`/chat-[a-f0-9]{16}-still-${scheme}[.]svg$`).test(path))).toBe(true);
    await expect(page.locator('img[src$="#sales"]')).toHaveAttribute("alt", /架空の売上データ.*4月の売上は24万円/);
    await expect(page.locator('img[src$="#holidays"]')).toHaveAttribute("alt", /2027年のGW.*7連休/);
    await expect(page.locator('img[src$="#review"]')).toHaveCount(0);
    await expect(page.locator('img[src$="#e2b"]')).toHaveAttribute("alt", /E2BでLinuxマシンを起動.*Terminal.*Chrome/);
    await expect(page.locator('img[src$="#mail"]')).toHaveAttribute("alt", /中継サーバー/);
    await expect(page.locator('img[src$="#trace"]')).toHaveAttribute("alt", /模擬ログ100万件.*timeout.*7,327件/);
    expect(html).not.toMatch(/reframe|星あて|カタチIQ/i);
    const links = await page.locator("a").evaluateAll(nodes => nodes.map(a => a.getAttribute("href")));
    expect(links).toContain("assets/generated/conversation.md");
    // 47 permanent destinations plus the local transcript.
    expect(new Set(links).size).toBe(48 + new Set(otherArticles.map(item => item.url)).size);
    for (const item of zenn) expect(links).toContain(item.url);
    expect(links.every(url => url === "assets/generated/conversation.md" || url?.startsWith("https://"))).toBe(true);
  });
}
