import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { profile } from "../../data/profile";
import { arrivesAt, continues, type Label, messages } from "../../src/readme/messages";
import { demos } from "../../src/readme/agent-demos";
import { renderReadme } from "../../src/readme/render";
import { FeedSnapshot } from "../../src/contract/schema";

const feeds = FeedSnapshot.parse(JSON.parse(readFileSync("data/snapshot/feeds.json", "utf8")));
const featuredStories = ["https://zenn.dev/nixo/articles/0487364330a3bf", "https://zenn.dev/fp16/articles/aa48dcae23974e"];
const otherArticles = feeds.zenn.filter(item => !featuredStories.includes(item.url));
// Public catalog, two permanent articles, FP16, two contributions and the trailer.
const permanentLinks = 47;
const omittedProjects = /星あて|カタチIQ|(?:uranai|iq|reframe)\.2-38|reframe/i;
const excludedWorks = /human-required-blog\.2-38|tamago-muku|oura-arena|星あて|カタチIQ|(?:uranai|iq|reframe)\.2-38|reframe/i;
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
    expect(readme).not.toMatch(/<details|<h[1-6]|^#|align="center"/m);
    expect(readme).not.toMatch(/shields\.io|assets\/photos|CONTACT SHEET/i);
  });

  it("uses left-aligned iMessage grouping with tails only on group-ending bubbles", () => {
    const transcript = readFileSync("assets/generated/conversation.md", "utf8");
    expect(readme).not.toContain('align="center"');
    expect(transcript).not.toContain('align="center"');
    const sheet = readSheet("still-light");
    for (const key of Object.keys(messages) as (keyof typeof messages)[]) {
      const fragment = sheet.split(`<view id="${key}"`)[1]!.split("<view ")[0]!;
      expect(fragment.includes("<path "), key).toBe(!continues.has(key));
    }
    expect(sheet).toContain('fill="#e9e9eb"');
    expect(sheet).toContain('fill="#007aff"');
    expect(readSheet("still-dark")).toContain('fill="#2c2c2e"');
    expect(readSheet("still-dark")).toContain('fill="#0a84ff"');
  });

  it("links playable games and public tools", () => {
    for (const host of ["shiomi", "mcp-hub", "send"]) {
      expect(readme).toContain(`https://${host}.2-38.com/`);
    }
    for (const repo of ["satoyama", "shiomi", "mcp-hub", "send"]) expect(readme).toContain(`https://github.com/kandotrun/${repo}`);
  });

  it("uses static alternatives for all three recordings", () => {
    for (const theme of ["dark", "light"]) {
      const sheet = readSheet("still-" + theme);
      const posters = [...sheet.matchAll(/preserveAspectRatio="xMidYMid meet" href="data:image\/webp;base64,([^"]+)"/g)];
      const files = [`chat-still-${theme}`, "satoyama-wide-still", "shiomi-wide-still"];
      expect(posters).toHaveLength(files.length);
      files.forEach((name, index) => {
        const file = readFileSync(`assets/showcase/${name}.webp`);
        expect(file.includes("ANIM")).toBe(false);
        expect(posters[index]?.[1]).toBe(file.toString("base64"));
      });
    }
  });

  it("keeps the public catalog and articles, without unavailable sites", () => {
    expect(readme.indexOf("里山")).toBeLessThan(readme.indexOf("水底の声"));
    const visible = readme.replace(/<details>[\s\S]*?<\/details>/g, "");
    expect(new Set(visible.match(/href="https:[^"]+/g)).size).toBe(permanentLinks + new Set(otherArticles.map(item => item.url)).size);
    for (const item of profile.featured) expect(visible).toContain(item.url);
    for (const item of profile.products) if (item.demo) expect(visible).toContain(item.demo);
    expect(visible).toContain('alt="{TRAC}"');
    expect(readme).toContain("https://github.com/kandotrun/human-required-blog");
    expect(readme).not.toMatch(excludedWorks);
    expect(JSON.stringify(profile)).not.toMatch(omittedProjects);
    expect(readFileSync("assets/generated/conversation.md", "utf8")).not.toMatch(excludedWorks);
    for (const variant of ["light", "dark", "still-light", "still-dark"]) {
      expect(readSheet(variant)).not.toMatch(excludedWorks);
    }
    for (const item of profile.oss.flatMap(group => group.entries)) expect(visible).toContain(item.url);
    for (const item of feeds.zenn) expect(visible).toContain(item.url);
  });

  it("has no visible link punctuation, text or independent animations", () => {
    expect(readme.replace(/<[^>]+>/g, "").trim()).toBe("");
    // The transcript is local. One game links from both a clip and a label.
    expect(readme.match(/<a href=/g)).toHaveLength(permanentLinks + 2 + otherArticles.length);
    expect(labels).toHaveLength(permanentLinks + 1 + otherArticles.length);
    expect(labels[0]?.after).toBe("stack");
    expect(labels.at(-1)?.after).toBe("bye");
    expect(readme.match(/<a href="[^"]+"><picture>/g)).toHaveLength(labels.length + 1);
  });
});

describe("sequential delivery", () => {
  it.each(["light", "dark"])("never reveals a %s label or clip before the preceding on-screen element", theme => {
    // Follow the actual README order, not the declaration order of SVG views.
    const parts = readSheet(theme).split('<view id="').slice(1);
    const reveals = new Map(parts.map(part => [
      part.split('"')[0],
      [...part.matchAll(/<animate attributeName="opacity" from="0" to="1" begin="(\d+)ms"/g)]
        .map(match => Number(match[1])),
    ]));
    const order = [...committed.matchAll(/<img src="[^"]+\.svg#(\w+)"/g)].map(match => match[1]!);
    expect(order.slice(0, 30)).toEqual([
      "hello", "work", "platform", "stack", "url0",
      "linux", "boot", "e2b", "browser", "residential",
      "example", "sales", "relay", "url1", "mail", "permissions", "logs", "url2", "url3", "trace",
      "search", "agents", "url4", "url5", "url6", "holidays", "rag", "url7", "lina", "transfer",
    ]);
    expect(order.indexOf("personal")).toBeGreaterThan(order.indexOf("devices"));
    expect(order.indexOf("personal")).toBeLessThan(order.indexOf("speech"));
    expect(order).not.toContain("review");
    expect(order).not.toContain("check");
    expect(order).not.toContain("retry");
    expect(order).toHaveLength(45 + 3 + 5 + labels.length - (otherArticles.length ? 0 : 1));
    expect(reveals.get("url0")).toEqual([6210]);
    expect(reveals.get("linux")).toEqual([7950]);
    expect(reveals.get("e2b")).toEqual([10550]);
    expect(reveals.get("sales")).toEqual([20070]);
    expect(reveals.get("holidays")).toEqual([41990]);
    let previous = 0;
    for (const id of order) {
      const times = reveals.get(id) ?? [];
      expect(times, id).toHaveLength(1);
      for (const time of times) {
        expect(time, id).toBeGreaterThanOrEqual(previous);
        previous = time;
      }
    }
  });

  it.each(["light", "dark"])("keeps all %s demos on the conversation clock and leaves the final answer visible", theme => {
    const animated = readSheet(theme);
    const still = readSheet("still-" + theme);
    const transcript = readFileSync("assets/generated/conversation.md", "utf8");
    const view = (sheet: string, id: string) =>
      sheet.split(`<view id="${id}"`)[1]!.split("<view ")[0]!;
    for (const [id, next] of [
      ["e2b", "browser"], ["sales", "relay"], ["mail", "permissions"],
      ["trace", "search"], ["holidays", "rag"],
    ] as const) {
      const item = demos[id];
      const start = Math.round(arrivesAt[item.after] * 1000) + item.delayMs;
      const fragment = view(animated, id);
      const poster = view(still, id);
      if ("prompt" in item) for (const demo of [fragment, poster]) {
        expect(demo).toMatch(/<text x="18" y="29"[^>]*>AIエージェント<\/text>/);
        expect(demo.split("AIエージェント")[0]).not.toMatch(/<path |<circle |type="rotate"/);
      }
      expect(fragment).toMatch(/<g opacity="0"[^>]*><animate attributeName="opacity"/);
      const cues = [...fragment.matchAll(/begin="(\d+)ms" dur="(\d+)ms"/g)];
      expect(cues.length).toBeGreaterThan(1);
      const end = Math.max(...cues.map(m => Number(m[1]) + Number(m[2])));
      expect(Math.min(...cues.map(m => Number(m[1])))).toBe(start);
      if ("prompt" in item) expect(end).toBe(start + 5915);
      else expect(end - start).toBeGreaterThan(2000);
      expect(end).toBeLessThan(arrivesAt[next] * 1000 - 750);
      expect(fragment).not.toContain("indefinite");
      if ("prompt" in item) {
        for (const line of [item.prompt, item.reply]) {
          for (const target of [fragment, poster, transcript, readme]) expect(target).toContain(line);
        }
      }
      expect(poster).not.toMatch(/<animate|opacity="0"/);
      expect(transcript).toContain(item.detail);
      expect(readme).toContain(item.detail);
    }
    expect(view(still, "holidays")).toContain(">有休</text>");
    expect(view(still, "holidays")).not.toContain(">平日</text>");
    expect(view(still, "sales")).toContain("架空の売上データ");
    expect(animated).not.toContain('<view id="review"');
    expect(still).not.toContain('<view id="review"');
    expect(view(still, "e2b")).toContain("Linux環境の例");
    expect(view(still, "e2b")).toContain(">起動完了</text>");
    expect(view(still, "e2b")).not.toContain(">起動中...</text>");
    expect(view(still, "e2b")).toContain(">Terminal</text>");
    expect(view(still, "e2b")).toContain(">Chrome</text>");
    expect(view(still, "e2b")).toContain(">コマンド実行完了</text>");
    expect(view(still, "e2b")).toContain(">操作完了</text>");
    expect(view(still, "e2b")).not.toContain(">操作する</text>");
    expect(view(still, "mail")).toContain("こっちでも動きました！");
    expect(view(still, "trace")).toMatch(/100万件.*>timeout<.*7,327 件.*5,692 ms/);
    expect(view(still, "trace")).not.toContain(">time<");
  });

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
      expect(views).toEqual(ids(still));
      expect(still).not.toMatch(/<set |<animate/);
      expect(Buffer.byteLength(sheet)).toBeLessThan(3_800_000);
      for (const suffix of ["", "-still"]) {
        const references = new RegExp(`chat${suffix}-${theme}\\.svg#(\\w+)`, "g");
        const used = (suffix ? ids(still) : views).filter(id => id !== "articles" || otherArticles.length > 0);
        const pictures = [...readme.matchAll(/<picture>.*?<\/picture>/g)];
        const selected = pictures.map(([html]) => {
          const matches = [...html.matchAll(references)].map(m => m[1]);
          // Phone sizing may repeat a source, but it must select the same view.
          expect(new Set(matches).size).toBe(1);
          return matches[0];
        });
        expect(selected.sort()).toEqual(used.sort());
      }
      const bubbles = sheet.split('<view id="').slice(1).filter(view => Object.hasOwn(messages, view.split('"')[0]!));
      const times = bubbles.map(view => Number(view.match(/type="translate" values="0 5;0 0" begin="(\d+)ms"/)?.[1]));
      expect(times).toEqual(Object.values(arrivesAt).map(time => Math.round(time * 1000)));
      const clips = [...sheet.matchAll(/calcMode="discrete" begin="(\d+)ms"/g)].map(m => Number(m[1]));
      expect(clips).toEqual([arrivesAt.town, arrivesAt.closeup, arrivesAt.horror].map(time => Math.round(time * 1000) + 300));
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
  expect(new Set(page.match(/href="https:[^"]+/g)).size).toBe(permanentLinks + count);
  expect(page.includes("chat-light.svg#articles")).toBe(count > 0);
  expect(page).toContain("chat-light.svg#bye");
});

it("keeps permanent links with the right stories even when every feed article is already featured", () => {
  const zenn = featuredStories.map(url => ({ title: "Article", url, publishedAt: "2026-02-01T10:00:00Z" }));
  const page = renderReadme({ profile, feeds: { ...feeds, zenn } });
  const rows = page.split("\n\n");
  expect(page).not.toContain("chat-light.svg#articles");
  for (const [id, url] of [
    ["personal", "https://github.com/kandotrun/by-human"],
    ["rag", featuredStories[1]!], ["teen", featuredStories[0]!],
    ["transfer", "https://fp16.co.jp/member/"],
    ["broadcast", "https://prtimes.jp/main/html/rd/p/000000001.000143111.html"],
    ["contributions", "https://github.com/Shudesu/line-harness-oss/pull/150"],
    ["contributions", "https://github.com/Shudesu/line-harness-oss/pull/151"],
    ["devices", "https://github.com/kandotrun/oh-my-openclaw-macos"],
    ["society", "https://github.com/kandotrun/happiness-lab"],
    ["training", "https://github.com/kandotrun/satoyama"],
    ["light", "https://shiomi.2-38.com/trailer/"],
  ] as const) {
    expect(page.split(`href="${url}"`)).toHaveLength(2);
    expect(rows.find(row => row.includes(`chat-light.svg#${id}"`))).toContain(`href="${url}"`);
  }
});
