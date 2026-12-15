import { spawnSync } from "node:child_process";
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { GENERATED_DIR } from "../../src/readme/paths";

it("keeps the published files through a failed CLI build and removes stale SVGs on retry", async () => {
  const root = await mkdtemp(join(tmpdir(), "profile-build-"));
  const readme = join(root, "README.md");
  const stale = join(root, GENERATED_DIR, "old-panel.svg");
  const build = () =>
    spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), resolve("src/cli/build.ts")], {
      cwd: root,
      encoding: "utf8",
      timeout: 20_000,
    });

  try {
    await mkdir(join(root, GENERATED_DIR), { recursive: true });
    await writeFile(readme, "Previous profile");
    await writeFile(stale, "Previous panel");
    await mkdir(join(root, "data/snapshot"), { recursive: true });
    await copyFile("tests/fixtures/contrib-snapshot.json", join(root, "data/snapshot/github.json"));
    await copyFile("data/snapshot/feeds.json", join(root, "data/snapshot/feeds.json"));

    // Valid snapshots but no renderer assets. Exercise the real CLI's cleanup order.
    const failed = build();
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("ENOENT");
    expect(await readFile(readme, "utf8")).toBe("Previous profile");
    expect(await readFile(stale, "utf8")).toBe("Previous panel");

    for (const dir of ["fonts", "photos", "showcase"]) {
      await cp(join("assets", dir), join(root, "assets", dir), { recursive: true });
    }
    const recovered = build();
    expect(recovered.status, recovered.stderr).toBe(0);
    expect(await readFile(readme, "utf8")).toContain(GENERATED_DIR);
    expect(await readFile(join(root, GENERATED_DIR, "stats-dark.svg"), "utf8")).toContain("<svg");
    await expect(readFile(stale)).rejects.toMatchObject({ code: "ENOENT" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
