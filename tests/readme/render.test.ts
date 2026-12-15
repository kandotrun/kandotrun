import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { profile } from "../../data/profile";
import { renderReadme } from "../../src/readme/render";
import { FeedSnapshot } from "../../src/contract/schema";

const feeds = FeedSnapshot.parse(JSON.parse(readFileSync("data/snapshot/feeds.json", "utf8")));
const readme = renderReadme({ profile, feeds });

describe("showcase", () => {
  it("keeps the committed profile in sync with scheduled regeneration", () => {
    expect(readFileSync("README.md", "utf8")).toBe(readme);
    expect(readme).toContain(profile.nameJa);
    expect(readme).not.toMatch(/<details|<h[1-6]|^#/m);
    expect(readme).not.toMatch(/shields\.io|assets\/photos|CONTACT SHEET|github.com\/kandotrun\/satoyama/i);
  });

  it("links playable games and public tools", () => {
    for (const host of ["shiomi", "mcp-hub", "send"]) {
      expect(readme).toContain(`https://${host}.2-38.com/`);
    }
    for (const repo of ["shiomi", "mcp-hub", "send"]) expect(readme).toContain(`https://github.com/kandotrun/${repo}`);
  });

  it("ships two silent loops and still alternatives outside the cleaned directory", () => {
    const paths = readme.match(/assets\/showcase\/(?!chat-)[\w-]+\.webp/g) ?? [];
    expect(new Set(paths).size).toBe(4);
    let bytes = 0;
    for (const path of paths) {
      const file = readFileSync(path);
      expect(file.toString("ascii", 8, 12)).toBe("WEBP");
      expect(file.includes("ANIM")).toBe(!path.endsWith("-still.webp"));
      bytes += file.length;
    }
    expect(bytes).toBeLessThan(2_000_000);
  });

  it("keeps the public catalog and articles, without unavailable sites", () => {
    expect(readme.indexOf("里山")).toBeLessThan(readme.indexOf("水底の声"));
    const visible = readme.replace(/<details>[\s\S]*?<\/details>/g, "");
    expect(new Set(visible.match(/href="https:[^"]+/g)).size).toBe(39 + new Set(feeds.zenn.map(item => item.url)).size);
    for (const item of profile.featured) expect(visible).toContain(item.url);
    for (const item of profile.products) if (item.demo) expect(visible).toContain(item.demo);
    expect(visible).toContain(">{TRAC}</a>");
    expect(readme).toContain("https://github.com/kandotrun/human-required-blog");
    expect(readme).not.toMatch(/human-required-blog\.2-38|tamago-muku|oura-arena/);
    for (const item of profile.oss.flatMap(group => group.entries)) expect(visible).toContain(item.url);
    for (const item of feeds.zenn) expect(visible).toContain(item.url);
  });

  it.each(["dark", "light"])("pairs the %s single-play chat with a still", theme => {
    for (const suffix of ["", "still-"]) {
      const path = `assets/showcase/chat-${suffix}${theme}.webp`;
      expect(readme).toContain(path);
      const file = readFileSync(path);
      expect(file.toString("ascii", 8, 12)).toBe("WEBP");
      expect(file.includes("ANIM")).toBe(!suffix);
      if (!suffix) {
        // WebP ANIM stores the play count after its four-byte background.
        expect(file.readUInt16LE(file.indexOf("ANIM") + 12)).toBe(1);
      }
      expect(file.length).toBeLessThan(suffix ? 160_000 : 2_600_000);
    }
  });
});

describe("sequential delivery", () => {
  it("uses a single ordered sheet per theme and an immediate transcript", () => {
    const transcript = readFileSync("assets/generated/conversation.md", "utf8");
    expect(readme).toContain('href="assets/generated/conversation.md"');
    const external = (page: string) => page.match(/href="https:[^"]+"/g);
    expect(external(transcript)).toEqual(external(readme));
    expect(transcript).not.toMatch(/\.svg|<source/);
    for (const theme of ["light", "dark"]) {
      const sheet = readFileSync(`assets/generated/chat-${theme}.svg`, "utf8");
      const still = readFileSync(`assets/generated/chat-still-${theme}.svg`, "utf8");
      const ids = (s: string) => [...s.matchAll(/<view id="(\w+)"/g)].map(m => m[1]);
      const views = ids(sheet);
      expect(views).toEqual(ids(still));
      expect(views).toHaveLength(24);
      expect(views.at(-1)).toBe("bye");
      expect(still).not.toMatch(/<set |<animate/);
      for (const suffix of ["", "-still"]) {
        const references = new RegExp(`chat${suffix}-${theme}\\.svg#(\\w+)`, "g");
        const used = views.filter(id => id !== "articles" || feeds.zenn.length > 0);
        expect([...readme.matchAll(references)].map(m => m[1])).toEqual(used);
      }
      const times = [...sheet.matchAll(/<set [^>]*dur="(\d+)ms"/g)].map(m => Number(m[1]));
      expect(times).toHaveLength(views.length);
      times.forEach((t, i) => expect(t - (times[i - 1] ?? 8125)).toBeGreaterThan(1000));
    }
  });
});

it.each([0, 4, 5])("keeps the catalog and closing message with %i Zenn entries", count => {
  const zenn = Array.from({ length: count }, (_, i) => ({
    title: "Article " + i, url: "https://zenn.dev/example/articles/" + i, publishedAt: "2026-01-01T00:00:00Z",
  }));
  const page = renderReadme({ profile, feeds: { ...feeds, zenn } });
  expect(new Set(page.match(/href="https:[^"]+/g)).size).toBe(39 + count);
  expect(page.includes("chat-light.svg#articles")).toBe(count > 0);
  expect(page).toContain("chat-light.svg#bye");
});
