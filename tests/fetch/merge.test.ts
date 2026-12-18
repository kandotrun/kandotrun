import { describe, expect, it } from "vitest";
import type { FeedSnapshot } from "../../src/contract/schema";
import { mergeFeedSnapshot } from "../../src/fetch/merge";

const NOW = new Date("2026-10-21T03:00:00.000Z");
const article = { title: "a", url: "https://zenn.dev/nixo/articles/a", publishedAt: "2026-10-01T00:00:00Z" };
const video = {
  id: "vwBRNTa6gVY",
  title: "v",
  url: "https://www.youtube.com/watch?v=vwBRNTa6gVY",
  thumbnail: "https://i.ytimg.com/vi/vwBRNTa6gVY/mqdefault.jpg",
  viewCount: 71000,
};
const previous: FeedSnapshot = { fetchedAt: "2026-10-20T00:00:00Z", zenn: [article], youtube: [video] };

describe("mergeFeedSnapshot", () => {
  it("uses every freshly fetched part and stamps the current time", () => {
    const fresh = { zenn: [{ ...article, title: "new" }], youtube: [{ ...video, viewCount: 72000 }] };
    expect(mergeFeedSnapshot(previous, fresh, NOW)).toEqual({ fetchedAt: "2026-10-21T03:00:00Z", ...fresh });
  });

  it("keeps the previous part when a source failed (undefined)", () => {
    const merged = mergeFeedSnapshot(previous, { zenn: [{ ...article, title: "new" }] }, NOW);
    expect(merged.youtube).toEqual([video]);
    expect(merged.zenn[0]?.title).toBe("new");
  });

  it("clears a successfully emptied feed while preserving a failed source across refreshes", () => {
    const emptied = mergeFeedSnapshot(previous, { zenn: [] }, NOW);
    expect(emptied.zenn).toEqual([]);
    expect(emptied.youtube).toEqual([video]);
    const refreshed = mergeFeedSnapshot(emptied, { youtube: [] }, NOW);
    expect(refreshed.zenn).toEqual([]);
    expect(refreshed.youtube).toEqual([]);
    expect(previous.zenn).toEqual([article]);
    expect(previous.youtube).toEqual([video]);
  });

  it("isolates retained articles and new videos from later edits to the merged snapshot", () => {
    const cached = structuredClone(previous);
    const fresh = { youtube: [{ ...video, viewCount: 72000 }] };
    const merged = mergeFeedSnapshot(cached, fresh, NOW);
    merged.zenn[0]!.title = "edited";
    merged.youtube[0]!.viewCount = 0;
    expect(cached).toEqual(previous);
    expect(fresh.youtube[0]?.viewCount).toBe(72000);
  });

  it("falls back to an empty list when there is nothing to keep", () => {
    expect(mergeFeedSnapshot(null, {}, NOW)).toEqual({ fetchedAt: "2026-10-21T03:00:00Z", zenn: [], youtube: [] });
  });

  it("returns a snapshot that satisfies the contract", () => {
    expect(() => mergeFeedSnapshot(previous, { youtube: [{ ...video, viewCount: -1 }] }, NOW)).toThrow();
  });
});
