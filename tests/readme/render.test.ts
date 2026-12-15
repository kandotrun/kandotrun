import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { profile } from "../../data/profile";
import { renderReadme } from "../../src/readme/render";
import { renderHarbor } from "../../src/render/harbor";
import { themes } from "../../src/render/theme";
import { fakeAssets } from "../helpers/fake-assets";
import { expectGithubSafeSvg } from "../helpers/svg-assert";

const feeds = { fetchedAt: "2026-10-21T00:00:00.000Z", zenn: [], youtube: [] };
const readme = renderReadme({ profile, feeds });

describe("showcase", () => {
  it("keeps the committed profile in sync with scheduled regeneration", () => {
    expect(readFileSync("README.md", "utf8")).toBe(readme);
    expect(readme).toContain(profile.intro);
    expect(readme).not.toMatch(/shields\.io|assets\/photos|CONTACT SHEET|github.com\/kandotrun\/satoyama/i);
  });

  it("links playable games and public tools", () => {
    for (const host of ["shiomi", "iq", "uranai", "mcp-hub", "send"]) {
      expect(readme).toContain(`https://${host}.2-38.com/`);
    }
    for (const repo of ["shiomi", "mcp-hub", "send"]) expect(readme).toContain(`https://github.com/kandotrun/${repo}`);
  });

  it("ships four silent loops and still alternatives outside the cleaned directory", () => {
    const paths = readme.match(/assets\/showcase\/[\w-]+\.webp/g) ?? [];
    expect(new Set(paths).size).toBe(8);
    let bytes = 0;
    for (const path of paths) {
      const file = readFileSync(path);
      expect(file.toString("ascii", 8, 12)).toBe("WEBP");
      expect(file.includes("ANIM")).toBe(!path.endsWith("-still.webp"));
      bytes += file.length;
    }
    expect(bytes).toBeLessThan(1_600_000);
  });

  it.each([themes.dark, themes.light])("renders a self-contained $name harbor", async theme => {
    const svg = await renderHarbor(profile.name, { theme, assets: fakeAssets() });
    expectGithubSafeSvg(svg, { maxBytes: 60_000 });
    expect(svg).toContain(profile.name);
    expect(svg).toContain("@keyframes signal");
  });
});
