// Renders every generated file in memory: themed SVGs under assets/generated/
// and README.md. src/cli/build.ts writes the result only once all of it has
// rendered, so a renderer that throws leaves the previous output untouched.
import { createHash } from "node:crypto";
import type { FeedSnapshot, GitHubSnapshot, PhotoMeta, Profile } from "../contract/schema";
import { generatedPath } from "../readme/paths";
import { renderReadme, transcriptPath } from "../readme/render";
import { type Label, sheetPath, renderSheet } from "../readme/messages";
import { renderContrib } from "../render/contrib";
import { renderStats } from "../render/stats";
import { themeNames, themes } from "../render/theme";
import type { AssetLoader, RenderContext } from "../render/types";

export interface BuildInput {
  profile: Profile;
  photos: PhotoMeta[];
  github: GitHubSnapshot;
  feeds: FeedSnapshot;
}

/** Repository-relative path → file content. */
export async function buildAll(input: BuildInput, assets: AssetLoader): Promise<Map<string, string>> {
  const { profile, github, feeds } = input;
  const files = new Map<string, string>();
  const labels: Label[] = [];
  let readme = renderReadme({ profile, feeds }, false, labels);
  // GitHub caches raw files independently of README and its link targets.
  // A new sheet must never reuse captions from a previous feed or layout.
  function publishSheet(path: string, svg: string) {
    const hash = createHash("sha256").update(svg).digest("hex").slice(0, 16);
    const revision = path.replace("chat-", `chat-${hash}-`);
    files.set(revision, svg);
    readme = readme.replaceAll(path + "#", revision + "#");
  }
  for (const name of themeNames) {
    const ctx: RenderContext = { theme: themes[name], assets };
    for (const still of [true, false]) {
      publishSheet(sheetPath(name, still), renderSheet(name, labels, {
        opening: await assets.frames("chat-" + name, still),
        satoyama: await assets.frames("satoyama", still),
        shiomi: await assets.frames("shiomi", still),
      }, still));
    }
    files.set(generatedPath("stats", name), await renderStats(github, ctx));
    files.set(generatedPath("contrib", name), await renderContrib(github, ctx));
  }
  files.set("README.md", readme);
  files.set(transcriptPath, renderReadme({ profile, feeds }, true));
  return files;
}
