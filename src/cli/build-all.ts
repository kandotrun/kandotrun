// Renders every generated file in memory: themed SVGs under assets/generated/
// and README.md. src/cli/build.ts writes the result only once all of it has
// rendered, so a renderer that throws leaves the previous output untouched.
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
  files.set("README.md", renderReadme({ profile, feeds }, false, labels));
  for (const name of themeNames) {
    const ctx: RenderContext = { theme: themes[name], assets };
    files.set(sheetPath(name, true), renderSheet(name, labels));
    files.set(sheetPath(name), renderSheet(name, labels, {
      opening: await assets.frames("chat-" + name),
      satoyama: await assets.frames("satoyama"),
      shiomi: await assets.frames("shiomi"),
    }));
    files.set(generatedPath("stats", name), await renderStats(github, ctx));
    files.set(generatedPath("contrib", name), await renderContrib(github, ctx));
  }
  files.set(transcriptPath, renderReadme({ profile, feeds }, true));
  return files;
}
