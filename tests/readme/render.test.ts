import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { profile } from "../../data/profile";
import { arrivesAt, type Label } from "../../src/readme/messages";
import { renderReadme } from "../../src/readme/render";
import { FeedSnapshot } from "../../src/contract/schema";

const feeds = FeedSnapshot.parse(JSON.parse(readFileSync("data/snapshot/feeds.json", "utf8")));
const committed = readFileSync("README.md", "utf8");
function readSheet(variant: string) {
  const match = committed.match(new RegExp(`assets/generated/chat-([a-f0-9]{16})-${variant}[.]svg`));
  if (!match) throw new Error("Missing sheet " + variant);
  const svg = readFileSync(match[0], "utf8");
  expect(createHash("sha256").update(svg).digest("hex").slice(0, 16)).toBe(match[1]);
  return svg;
}
const labels: Label[] = [];
const readme = renderReadme({ profile, feeds }, false, labels);

describe("showcase", () => {
  it("keeps the committed profile in sync with scheduled regeneration", () => {
    expect(committed.replaceAll(/chat-[a-f0-9]{16}-/g, "chat-")).toBe(readme);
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

  it("uses static alternatives for all three recordings", () => {
    const posters = new Set(readme.match(/assets\/showcase\/[\w-]+\.webp/g));
    expect(posters.size).toBe(4);
    for (const path of posters) {
      expect(path).toContain("-still");
      const file = readFileSync(path);
      expect(file.toString("ascii", 8, 12)).toBe("WEBP");
      expect(file.includes("ANIM")).toBe(false);
    }
  });

  it("keeps the public catalog and articles, without unavailable sites", () => {
    expect(readme.indexOf("里山")).toBeLessThan(readme.indexOf("水底の声"));
    const visible = readme.replace(/<details>[\s\S]*?<\/details>/g, "");
    expect(new Set(visible.match(/href="https:[^"]+/g)).size).toBe(39 + new Set(feeds.zenn.map(item => item.url)).size);
    for (const item of profile.featured) expect(visible).toContain(item.url);
    for (const item of profile.products) if (item.demo) expect(visible).toContain(item.demo);
    expect(visible).toContain('alt="{TRAC}"');
    expect(readme).toContain("https://github.com/kandotrun/human-required-blog");
    expect(readme).not.toMatch(/human-required-blog\.2-38|tamago-muku|oura-arena/);
    for (const item of profile.oss.flatMap(group => group.entries)) expect(visible).toContain(item.url);
    for (const item of feeds.zenn) expect(visible).toContain(item.url);
  });

  it("has no visible link punctuation, text or independent animations", () => {
    expect(readme.replace(/<[^>]+>/g, "").trim()).toBe("");
    expect(readme.match(/<a href=/g)).toHaveLength(41 + feeds.zenn.length);
    expect(labels).toHaveLength(40 + feeds.zenn.length);
    expect(labels[0]?.after).toBe("hello");
    expect(labels.at(-1)?.after).toBe("bye");
    expect(readme.match(/<a href="[^"]+"><picture>/g)).toHaveLength(labels.length + 1);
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
      const sheet = readSheet(theme);
      const still = readSheet("still-" + theme);
      const ids = (s: string) => [...s.matchAll(/<view id="(\w+)"/g)].map(m => m[1]);
      const views = ids(sheet);
      expect(sheet.match(/<svg\b/g)).toHaveLength(1);
      expect(sheet.match(/<clipPath /g)).toHaveLength(3);
      expect(views).toEqual(["opening", "satoyama", "shiomi", ...ids(still)]);
      expect(still).not.toMatch(/<set |<animate/);
      expect(Buffer.byteLength(sheet)).toBeLessThan(3_800_000);
      for (const suffix of ["", "-still"]) {
        const references = new RegExp(`chat${suffix}-${theme}\\.svg#(\\w+)`, "g");
        const used = (suffix ? ids(still) : views).filter(id => id !== "articles" || feeds.zenn.length > 0);
        expect([...readme.matchAll(references)].map(m => m[1]).sort()).toEqual(used.sort());
      }
      const times = [...sheet.matchAll(/type="translate" values="0 5;0 0" begin="(\d+)ms"/g)].map(m => Number(m[1]));
      expect(times).toEqual(Object.values(arrivesAt).map(time => Math.round(time * 1000)));
      const clips = [...sheet.matchAll(/calcMode="discrete" begin="(\d+)ms"/g)].map(m => Number(m[1]));
      expect(clips).toEqual([2300, 8425, 17600]);
      expect(sheet.match(/repeatCount="indefinite"/g)).toHaveLength(2);
      for (const label of labels) {
        const view = sheet.slice(sheet.indexOf(`<view id="${label.id}"`)).split("</g>", 1)[0]!;
        expect(view).toContain('opacity="0"');
        expect(view).toContain(`begin="${Math.round(arrivesAt[label.after] * 1000) + 260}ms"`);
      }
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
