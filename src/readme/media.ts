// MEDIA section body: newest Zenn articles as a Markdown list. Pure:
// FeedSnapshot in, Markdown out. The caller (render.ts) owns the "### MEDIA"
// heading and drops it when this returns "".
import type { FeedItem, FeedSnapshot } from "../contract/schema";

/** Japan has no DST, so a fixed offset gives the date readers see on Zenn. */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

function jstDate(iso: string): string {
  return new Date(Date.parse(iso) + JST_OFFSET_MS).toISOString().slice(0, 10);
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function newestFirst(items: readonly FeedItem[]): FeedItem[] {
  return [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/**
 * Markdown link text: HTML specials become entities (so "&copy;" stays literal)
 * and every character with inline meaning in GFM is backslash-escaped,
 * including `|` (tables), `~` (strikethrough) and `$` (math).
 */
function mdText(text: string): string {
  return oneLine(text)
    .replace(/[\\`*_[\]|~$]/g, (ch) => `\\${ch}`)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Markdown link destination: no raw parentheses, whitespace or angle brackets. */
function mdUrl(url: string): string {
  return url.replace(/[()<>\s]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
}

function zennList(items: readonly FeedItem[]): string {
  return newestFirst(items)
    .map((item) => `- \`${jstDate(item.publishedAt)}\` · [${mdText(item.title)}](${mdUrl(item.url)})`)
    .join("\n");
}

export function renderMedia(feeds: FeedSnapshot): string {
  if (feeds.zenn.length === 0) return "";
  return [`#### Zenn <sub>新着記事</sub>`, zennList(feeds.zenn)].join("\n\n");
}
