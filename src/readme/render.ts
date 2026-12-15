// Scheduled builds replace README.md and assets/generated, leaving the approved
// chat animation and recorded game clips in assets/showcase untouched.
import type { FeedSnapshot, Profile } from "../contract/schema";
import { esc } from "../render/svg";
import { type Demo, demos, demoSize } from "./agent-demos";
import { type Label, type Message, labelFor, messages, sheetPath } from "./messages";

export interface ReadmeInput {
  profile: Profile;
  feeds: FeedSnapshot;
}

const center = (body: string) => `<p align="center">${body}</p>`;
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
  // belongs to a bubble, so omitting height would shrink the whole diagram.
  // Size the same fragment to the phone column, with no additional downloads.
  const narrow = Object.hasOwn(demos, id) ? [340, 368, 396, 424].flatMap(limit => {
    const repoGutters = 66; // The profile has another 16px of horizontal padding.
    const h = Math.round((limit - repoGutters) * demoSize.height / demoSize.width);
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

const articleNames = new Map([
  ["8f5807a6cefd36", "AIが生成したHTMLを安全に配信するには"],
  ["3139042d4034f2", "「辛いラーメン」と日本語の読み推定"],
  ["c3a080a68b3b59", "Google CloudでのRAGと埋め込みモデル"],
  ["58ae408cdd5539", "Perplexity Agent APIでスクレイピング"],
  ["aa48dcae23974e", "日本語RAGの6構成を2,000問で比較"],
]);

export const transcriptPath = "assets/generated/conversation.md";

export function renderReadme({ profile, feeds }: ReadmeInput, instant = false, labels: Label[] = []): string {
  const anchor = ({ name, url }: Link, after: Message) => {
    const label = labelFor("url" + labels.length, name, after);
    labels.push(label);
    const body = instant ? esc(name) : picture(label.id, name, label.width, label.height);
    return `<a href="${esc(url)}">${body}</a>`;
  };
  const message = (key: Message | Message[], ...rows: Link[][]) => {
    const group = Array.isArray(key) ? key : [key];
    const lines = group.map(id => instant ? esc(messages[id].join(" ")) : picture(id, messages[id].join(" "), 384));
    const links = rows.map(line => line.map(item => anchor(item, group[group.length - 1]!)).join(instant ? "　·　" : " "));
    return center([...lines, ...links].join("<br>"));
  };
  const demo = (id: Demo) => {
    const { prompt, detail, reply } = demos[id];
    const lines = [`「${prompt}」`, detail, `「${reply}」`];
    return center(instant ? lines.map(esc).join("<br>") : picture(id, lines.join(" "), demoSize.width, demoSize.height));
  };
  const attachment = (id: string, alt: string, href?: string) => {
    const body = instant ? `<img src="../showcase/${id}-wide-still.webp" alt="${esc(alt)}" width="364">`
      : picture(id, alt, 364, 205);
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
    projects.set(name, extra ? [link(name, url), link("デモ", extra.url)] : [link(name, url)]);
  }
  projects.set("trac", [link("{TRAC}", "https://apps.apple.com/us/app/trac-travel-memories/id6755861910")]);
  function works(...ids: string[]) {
    return row(...ids.flatMap(id => {
      const item = projects.get(id);
      if (!item) throw new Error(`Missing public project: ${id}`);
      return item;
    }));
  }
  const articles = [...feeds.zenn].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .map(item => [link(articleNames.get(item.url.split("/").pop() ?? "") ?? item.title, item.url)]);
  return [
    "<!-- Generated by src/cli/build.ts. Edit the chat in src/readme/. -->",
    message(["hello", "work"]),
    message(["platform", "stack"]),
    !instant && center(anchor(link("待たずに全文を読む", transcriptPath), "stack")),
    demo("sales"),
    message("agents", row(link("mcp-hub", "https://mcp-hub.2-38.com/"), link("ソース", repo + "/mcp-hub")), works("x-mcp", "reframe")),
    demo("holidays"),
    message("voice", works("Voice2Agent", "Tashika", "voiceinput")),
    message("devices", works("by-human", "we-are-agents"), works("r1-hermes", "oh-my-openclaw-ios")),
    message("speech", works("jrm")),
    message(["share", "giga"], works("giga-site")),
    message("send", works("send")),
    message("web", works("txt", "human-required-blog"), works("koreka", "kaiwa")),
    message("tools", works("traceglass", "r2-mountain")),
    message("photos", works("afterimage-app", "kururi-ai"), works("gemini-indoor-localization"), works("hermes-video-understanding")),
    message("cameras", works("teslacam-viewer", "supercamera"), works("tapo-care-backup")),
    message("maps", works("trac", "life-atlas")),
    message(["dream", "now"]),
    message("town"),
    !instant && center(picture("opening", "里山の格子が立ち上がり、川と街に色が広がる様子", 352, 198)),
    message("closeup"),
    center(attachment("satoyama", "里山の川辺でサギが魚を狙い、住民が橋を渡る様子")),
    message("rain"),
    message(["residents", "training"]),
    message("horror"),
    center(attachment("shiomi", "水底の声で夜店の提灯をくぐり、海辺の鳥居へ歩く場面", shiomi)),
    message(["engine", "light"], row(link("PCで遊ぶ", shiomi), link("ソース", repo + "/shiomi"))),
    articles.length && message("articles", ...articles),
    message("bye", row(link("kan.run", profile.website), link("Zenn", "https://zenn.dev/" + profile.zennUser), link("GitHub", repo + "?tab=repositories"))),
  ].filter(Boolean).join("\n\n") + "\n";
}
