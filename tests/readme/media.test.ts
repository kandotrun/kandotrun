import { describe, expect, it } from "vitest";
import type { FeedItem, FeedSnapshot } from "../../src/contract/schema";
import { renderMedia } from "../../src/readme/media";

const zenn: FeedItem[] = [
  {
    title: "AI生成HTMLを「信頼せず」に配信する",
    url: "https://zenn.dev/nixo/articles/8f5807a6cefd36",
    publishedAt: "2026-06-22T02:04:09Z",
  },
  {
    // 16:13 UTC is already the next day in Japan.
    title: "日本語読み推定モデルを自作した",
    url: "https://zenn.dev/nixo/articles/3139042d4034f2",
    publishedAt: "2026-06-11T16:13:54Z",
  },
];

function snapshot(parts: Partial<FeedSnapshot> = {}): FeedSnapshot {
  return { fetchedAt: "2026-10-21T03:00:00Z", zenn, youtube: [], ...parts };
}

describe("renderMedia", () => {
  const md = renderMedia(snapshot());

  it("renders nothing when there are no articles", () => {
    expect(renderMedia(snapshot({ zenn: [] }))).toBe("");
  });

  it("lists Zenn articles as `YYYY-MM-DD` · [title](url), dated in Japan time", () => {
    expect(md).toBe(
      [
        "#### Zenn <sub>新着記事</sub>",
        "",
        "- `2026-06-22` · [AI生成HTMLを「信頼せず」に配信する](https://zenn.dev/nixo/articles/8f5807a6cefd36)",
        "- `2026-06-12` · [日本語読み推定モデルを自作した](https://zenn.dev/nixo/articles/3139042d4034f2)",
      ].join("\n"),
    );
  });

  it("orders Zenn newest first, regardless of snapshot order", () => {
    expect(renderMedia(snapshot({ zenn: [...zenn].reverse() }))).toBe(md);
  });

  it("writes plain Markdown only: no HTML cards and no trailing spaces for stray line breaks", () => {
    expect(md).not.toMatch(/<(table|br|img|p)\b/);
    expect(md).toMatch(/#### Zenn[^\n]*\n\n- /);
    expect(md).not.toMatch(/ {2,}$/m);
    expect(md.endsWith("\n")).toBe(false);
  });

  it("is deterministic", () => {
    expect(renderMedia(snapshot())).toBe(md);
  });

  describe("escaping hostile titles", () => {
    const nasty = 'a [b] | <c> & "d" `e` *f* _g_ ~h~ \\ $x$ &copy;';
    const out = renderMedia(snapshot({ zenn: [{ ...zenn[0]!, title: nasty }] }));

    it("escapes Markdown link text", () => {
      const line = out.split("\n").find((l) => l.startsWith("- "));
      expect(line).toBe(
        "- `2026-06-22` · [a \\[b\\] \\| &lt;c&gt; &amp; \"d\" \\`e\\` \\*f\\* \\_g\\_ \\~h\\~ \\\\ \\$x\\$ &amp;copy;](https://zenn.dev/nixo/articles/8f5807a6cefd36)",
      );
    });

    it("keeps multi-line titles on one line", () => {
      const multi = renderMedia(snapshot({ zenn: [{ ...zenn[0]!, title: "line one\n\nline two" }] }));
      expect(multi).toContain("[line one line two]");
    });

    it("percent-encodes parentheses and spaces in Markdown link destinations", () => {
      const odd = renderMedia(snapshot({ zenn: [{ ...zenn[0]!, url: "https://zenn.dev/nixo/articles/a(b) c" }] }));
      expect(odd).toContain("](https://zenn.dev/nixo/articles/a%28b%29%20c)");
    });
  });
});
