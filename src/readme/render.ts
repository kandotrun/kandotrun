// Scheduled builds replace README.md and assets/generated, leaving the approved
// chat animation and recorded game clips in assets/showcase untouched.
import type { FeedSnapshot, Profile } from "../contract/schema";
import { esc } from "../render/svg";
import { type Demo, demos, demoWidth } from "./agent-demos";
import { type Label, type Message, labelFor, messages, messageSize, sheetPath } from "./messages";

export interface ReadmeInput {
  profile: Profile;
  feeds: FeedSnapshot;
}

const block = (body: string) => `<p>${body}</p>`;
const link = (name: string, url: string) => ({ name, url });
type Link = ReturnType<typeof link>;
const row = (...links: Link[]) => links;

function picture(id: string, alt: string, width: number, height?: number) {
  const path = (theme: string, still = false) =>
    `${sheetPath(theme, still)}#${id}`;
  const dark = "(prefers-color-scheme: dark)";
  const reduce = "(prefers-reduced-motion: reduce)";
  const variants = [
    [`${reduce} and ${dark}`, path("dark", true)],
    [reduce, path("light", true)],
    [dark, path("dark")],
    ["", path("light")],
  ] as const;
  // GitHub caps width but keeps the img height. The sheet's intrinsic ratio
  // belongs to the first bubble, so omitting height would distort taller views.
  // Size wide fragments to the phone column, with no additional downloads.
  const narrow = height && width > 280 ? [340, 368, 396, 424].flatMap(limit => {
    const repoGutters = 66; // The profile has another 16px of horizontal padding.
    const h = Math.round(Math.min(width, limit - repoGutters) * height / width);
    return variants.map(([media, src]) => {
      const query = [`(max-width: ${limit}px)`, media].filter(Boolean).join(" and ");
      return `<source media="${query}" srcset="${src}" width="${width}" height="${h}">`;
    });
  }) : [];
  return [
    "<picture>",
    ...narrow,
    ...variants.filter(([media]) => media).map(([media, src]) => `<source media="${media}" srcset="${src}">`),
    `<img src="${path("light")}" alt="${esc(alt)}" width="${width}"${height ? ` height="${height}"` : ""}>`,
    "</picture>",
  ].join("");
}

// Keep these two stories next to their demos as the latest-article feed rotates.
const voiceStory = "https://zenn.dev/nixo/articles/0487364330a3bf";
const ragStory = "https://zenn.dev/fp16/articles/aa48dcae23974e";
const projectNames = new Map([
  ["we-are-agents", "We Are Agents"],
  ["traceglass", "Traceglass"],
  ["happiness-lab", "豊かさと幸福の実験室"],
  ["oh-my-openclaw-ios", "iOS版"],
  ["oh-my-openclaw-macos", "Mac版（開発中）"],
]);
const articleNames = new Map([
  ["8f5807a6cefd36", "AIが生成したHTMLを安全に配信するには"],
  ["3139042d4034f2", "「辛いラーメン」と日本語の読み推定"],
  ["c3a080a68b3b59", "Google CloudでのRAGと埋め込みモデル"],
  ["58ae408cdd5539", "Perplexity Agent APIでスクレイピング"],
]);

export const transcriptPath = "assets/generated/conversation.md";

export function renderReadme({ profile, feeds }: ReadmeInput, instant = false, labels: Label[] = []): string {
  const anchor = ({ name, url }: Link, after: Message, firstInRow = true) => {
    const label = labelFor("url" + labels.length, name, after, firstInRow);
    labels.push(label);
    const body = instant ? esc(name) : picture(label.id, name, label.width, label.height);
    return `<a href="${esc(url)}">${body}</a>`;
  };
  const message = (key: Message | Message[], ...rows: Link[][]) => {
    const group = Array.isArray(key) ? key : [key];
    const lines = group.map(id => {
      if (instant) return esc(messages[id].join(" "));
      const { width, height } = messageSize(id);
      return picture(id, messages[id].join(" "), width, height);
    });
    const links = rows.map(line => line.map((item, i) => anchor(item, group[group.length - 1]!, i === 0)).join(instant ? "　·　" : " "));
    return block([...lines, ...links].join("<br>"));
  };
  const demo = (id: Demo) => {
    const scene = demos[id];
    const lines = "prompt" in scene ? ["「" + scene.prompt + "」", scene.detail, "「" + scene.reply + "」"] : [scene.detail];
    return block(instant ? lines.map(esc).join("<br>") : picture(id, lines.join(" "), demoWidth, scene.height));
  };
  const attachment = (id: string, alt: string, href?: string) => {
    const body = instant ? `<img src="../showcase/${id}-wide-still.webp" alt="${esc(alt)}" width="364">`
      : picture(id, alt, 372, 205);
    return href ? `<a href="${esc(href)}">${body}</a>` : body;
  };
  const repo = `https://github.com/${profile.handle}`;
  const shiomi = "https://shiomi.2-38.com/";
  const projects = new Map<string, Link[]>();
  for (const { id, title, url, repo } of profile.featured) {
    const source = repo && repo !== url ? [link("ソース", repo)] : [];
    projects.set(id, [link(id === "send" ? "send." : title, id === "send" ? url + "/" : url), ...source]);
  }
  for (const { name, demo } of profile.products) if (demo) projects.set(name, [link(name, demo)]);
  for (const { name, url, extra } of profile.oss.flatMap(group => group.entries)) {
    const source = link(projectNames.get(name) ?? name, url);
    projects.set(name, extra ? [source, link("デモ", extra.url)] : [source]);
  }
  projects.set("trac", [link("{TRAC}", "https://apps.apple.com/us/app/trac-travel-memories/id6755861910")]);
  function works(...ids: string[]) {
    return row(...ids.flatMap(id => {
      const item = projects.get(id);
      if (!item) throw new Error(`Missing public project: ${id}`);
      return item;
    }));
  }
  const articles = feeds.zenn.filter(item => item.url !== voiceStory && item.url !== ragStory)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .map(item => [link(articleNames.get(item.url.split("/").pop() ?? "") ?? item.title, item.url)]);
  return [
    "<!-- Generated by src/cli/build.ts. Edit the chat in src/readme/. -->",
    message(["hello", "work", "platform", "stack"]),
    !instant && block(anchor(link("待たずに全文を読む", transcriptPath), "stack", true)),
    message(["linux", "boot"]),
    demo("e2b"),
    message(["browser", "residential"]),
    message("example"),
    demo("sales"),
    message("relay", works("we-are-agents")),
    demo("mail"),
    message("permissions"),
    message("logs", works("traceglass")),
    demo("trace"),
    message("search"),
    message("agents", row(link("mcp-hub", "https://mcp-hub.2-38.com/"), link("ソース", repo + "/mcp-hub")), works("x-mcp")),
    demo("holidays"),
    message("rag", row(link("日本語RAGの比較記事", ragStory))),
    message(["lina", "transfer"], row(link("LinaとFP16の紹介", "https://fp16.co.jp/member/"))),
    message("teen", row(link("17歳のときの開発記事", voiceStory))),
    message("broadcast", row(link("テレビ朝日の番組への技術提供", "https://prtimes.jp/main/html/rd/p/000000001.000143111.html"))),
    message("voice", works("Voice2Agent", "Tashika", "voiceinput")),
    message("devices", works("oh-my-openclaw-ios", "oh-my-openclaw-macos"), works("r1-hermes")),
    message("personal", works("by-human")),
    message("speech", works("jrm")),
    message("contributions",
      row(link("流入リンクでタグを自動付与", "https://github.com/Shudesu/line-harness-oss/pull/150")),
      row(link("管理画面の更新バナーを非表示に", "https://github.com/Shudesu/line-harness-oss/pull/151"))),
    message(["share", "giga"], works("giga-site")),
    message("send", works("send")),
    message("web", works("txt", "human-required-blog"), works("koreka", "kaiwa")),
    message("tools", works("r2-mountain")),
    message("photos", works("afterimage-app", "kururi-ai"), works("gemini-indoor-localization"), works("hermes-video-understanding")),
    message("cameras", works("teslacam-viewer", "supercamera"), works("tapo-care-backup")),
    message("maps", works("trac", "life-atlas")),
    message("society", works("happiness-lab")),
    message(["dream", "now", "town"]),
    !instant && block(picture("opening", "里山の格子が立ち上がり、川と街に色が広がる様子", 360, 198)),
    message("closeup"),
    block(attachment("satoyama", "里山の川辺でサギが魚を狙い、住民が橋を渡る様子")),
    message(["rain", "residents", "training"], row(link("ソース", repo + "/satoyama"))),
    message("horror"),
    block(attachment("shiomi", "水底の声で夜店の提灯をくぐり、海辺の鳥居へ歩く場面", shiomi)),
    message(["engine", "light"], row(link("36秒の予告編", shiomi + "trailer/"), link("PCで遊ぶ", shiomi), link("ソース", repo + "/shiomi"))),
    articles.length && message("articles", ...articles),
    message("bye", row(link("kan.run", profile.website), link("Zenn", "https://zenn.dev/" + profile.zennUser), link("GitHub", repo + "?tab=repositories"))),
  ].filter(Boolean).join("\n\n") + "\n";
}
