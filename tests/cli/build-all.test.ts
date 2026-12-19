import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { photos } from "../../data/photos";
import { profile } from "../../data/profile";
import { buildAll } from "../../src/cli/build-all";
import { FeedSnapshot, GitHubSnapshot } from "../../src/contract/schema";
import { messages } from "../../src/readme/messages";
import { expectGithubSafeSvg } from "../helpers/svg-assert";
import { fakeAssets } from "../helpers/fake-assets";

const github = GitHubSnapshot.parse(JSON.parse(readFileSync("tests/fixtures/contrib-snapshot.json", "utf8")));
const feeds = FeedSnapshot.parse(JSON.parse(readFileSync("data/snapshot/feeds.json", "utf8")));
const input = { profile, photos, github, feeds };

describe("buildAll", () => {
  it("renders every themed SVG and README.md in memory", async () => {
    const files = await buildAll(input, fakeAssets());
    const svgs = [...files.keys()].filter((path) => path.endsWith(".svg"));
    // Chat bubbles, stats and contributions in both themes
    expect(svgs).toHaveLength((2 + 2) * 2);
    for (const path of svgs) {
      if (path.includes("/chat-")) {
        const svg = files.get(path)!;
        // The fake loader omits footage but renders the diagrams in full.
        const bytesFor = (ids: RegExp) => svg.split('<view id="').slice(1)
          .filter(part => ids.test(part))
          .reduce((bytes, part) => bytes + Buffer.byteLength(part), 0);
        const demoBytes = bytesFor(/^(sales|holidays)"/);
        const projectBytes = bytesFor(/^(e2b|mail|trace)"/);
        expect(demoBytes).toBeLessThan(52_000);
        expect(projectBytes).toBeLessThan(30_000);
        expectGithubSafeSvg(svg, { maxBytes: 96_000 + demoBytes + projectBytes });
        for (const key of Object.keys(messages)) expect(svg).toContain(`<view id="${key}"`);
      }
      expect(path.startsWith("assets/generated/"), path).toBe(true);
      expect(files.get(path)?.startsWith("<svg "), path).toBe(true);
    }
    expect([...files.keys()]).toContain("README.md");
  });

  it("links README.md to every chat SVG it builds", async () => {
    const files = await buildAll(input, fakeAssets());
    const readme = files.get("README.md") ?? "";
    const referenced = new Set(readme.match(/assets\/generated\/[^"\s)]+\.svg/g) ?? []);
    const built = new Set([...files.keys()].filter((path) => path.includes("/chat-")));
    expect([...referenced].sort()).toEqual([...built].sort());
  });

  it("refreshes every cached chat sheet when only an article caption changes", async () => {
    const render = (title: string) => buildAll({
      ...input,
      feeds: {
        ...feeds,
        zenn: [{ title, url: "https://zenn.dev/example/articles/abc", publishedAt: "2026-01-01T00:00:00Z" }],
      },
    }, fakeAssets());

    const previous = await render("Caption A");
    const updated = await render("Caption B");
    const readme = updated.get("README.md")!;
    const sheets = [...updated.keys()].filter(path => path.includes("/chat-"));
    expect(sheets).toHaveLength(4);
    for (const path of sheets) {
      expect(previous.has(path), path).toBe(false);
      expect(readme).toContain(path + "#");
    }
    for (const path of previous.keys()) {
      if (path.includes("/chat-")) expect(readme).not.toContain(path + "#");
    }
  });

  it("rejects without producing anything when a renderer throws", async () => {
    const assets = fakeAssets();
    assets.fontCss = async () => { throw new Error("missing font"); };
    await expect(buildAll(input, assets)).rejects.toThrow("missing font");
  });
});
