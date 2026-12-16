import { esc } from "../render/svg";
import { type Demo, demos, renderDemo } from "./agent-demos";

export const messages = {
  hello: ["こんにちは、二宮 貫です！"],
  work: ["いま広島で、AIエージェントを", "作ってます"],
  platform: ["あと、エージェントを動かす基盤も"],
  stack: ["こっちはベアメタルサーバーと", "E2Bを使ってます"],
  personal: ["個人で作ってるby-humanは", "自分のPCで動かして、iPhoneからも", "話しかけられます"],
  check: ["これ、もう1回やると同じタスクが", "2個できるかもしれないんですよね"],
  retry: ["なので結果が分からないときは", "自動でやり直さずに人に聞きます"],
  linux: ["E2BではChromeも入れた", "普通のLinuxマシンを用意してます"],
  boot: ["必要なときに一瞬で起動して、", "そのまま使い始められます"],
  browser: ["コマンドを打つだけじゃなくて、", "Chromeを開いて操作するところまで", "同じマシンでできます"],
  example: ["ほかにも、エージェントには", "こんなことを頼めます"],
  relay: ["We Are Agentsでは、僕のPCのAIから", "別の人のPCのAIに質問できます"],
  permissions: ["どこまでAIに任せるかは", "それぞれの持ち主が決めます"],
  logs: ["AIがどこで止まったかを追えるのが", "Traceglassです"],
  search: ["これ、デモ用のログが100万件あります", "検索部分はRustで書いて", "WebAssemblyで動かしてます"],
  agents: ["法令や天気をAIで調べられるように", "11のMCPサーバーをまとめた", "mcp-hubを公開してます"],
  rag: ["日本語のRAG、どの埋め込みモデルが", "いいのか気になって、6通りの構成を", "2,000問で比べてみました"],
  lina: ["少しさかのぼると、高校生だった", "2022年にLINEでAIと話せる", "「Lina」を作りました"],
  transfer: ["LINEの友だちは1万人以上に！", "Linaの事業はすでに譲渡してます"],
  teen: ["17歳のときにはAIと声で話せる", "Webアプリも作ってました"],
  broadcast: ["2024年には、僕が共同創業したFP16が", "テレビ朝日の番組にAIボイスクローンと", "AIアバターの生成技術を提供しました"],
  voice: ["話した言葉を文字にして", "AIへの指示にするのがVoice2Agent"],
  devices: ["Oh My OpenClawはiPhone版に続いて", "Mac版も開発中です"],
  speech: ["「辛いラーメン」の「辛い」は", "「つらい」じゃなくて「からい」", "読みを推定するモデルも作ってます"],
  contributions: ["LINE関連のOSS、line-harness-ossにも", "変更を2つ取り込んでもらいました"],
  share: ["AIで作ったHTML、特定の人にだけ", "見せたいことありませんか？"],
  giga: ["ギガサイト便なら、パスワード付きの", "URLでそのまま渡せます"],
  send: ["ファイルを送るならsend.", "名前ごと手元で暗号化します"],
  web: ["テキストの共有や、みんなで次に", "何をするか決める投票ツールも"],
  tools: ["MacのFinderからCloudflare R2を", "開けるようにしたのがr2-mountain"],
  photos: ["横向きに撮った写真の向きを", "自動で直すのがKururi AI"],
  cameras: ["車載カメラ6台分の映像を", "同時に再生するものも作りました"],
  maps: ["旅の記録を残すなら{TRAC}", "移動履歴を地図で見るならlife-atlas"],
  society: ["税率や労働時間を変えたら", "暮らしはどう変わるんだろうと思って", "180人の仮想社会も作ってみました"],
  dream: ["小学生の頃、ゲームクリエイターに", "なりたかったんですよ"],
  now: ["今ならなれそうだなと思って、", "最近はゲームも作ってます"],
  town: ["これが今作ってるMac向けの", "箱庭ゲーム「里山」です"],
  closeup: ["真ん中の橋、近くで見るとこんな感じ"],
  rain: ["雨が降ってから洞窟に最初の一滴が", "落ちるまで、土の湿り具合で", "時間が変わるんです"],
  residents: ["橋を渡ってる住民の次の行動は、", "空腹や喉の渇きに応じて", "自作のAIが選んでます"],
  training: ["行動はシミュレーションで学習", "会話には既存の言語モデルを使ってます"],
  horror: ["ブラウザで遊べるホラー「水底の声」", "通話中だけ、扉の向こうに", "昔の台所が現れます"],
  engine: ["両方の部屋を同時に描くエンジンは", "WebGL 2で自作しました"],
  light: ["光が壁や床で2回反射するところまで", "Embree 4で先に計算してます"],
  articles: ["ほかにもZennに開発の話を書いてます"],
  bye: ["ここまで見てくれてありがとう！"],
} as const;
export type Message = keyof typeof messages;
export const sheetPath = (theme: string, still = false) =>
  `assets/generated/chat${still ? "-still" : ""}-${theme}.svg`;
// A tail closes each group. A single author can send several short
// messages before an attachment or a new topic.
export const continues = new Set<Message>([
  "hello", "work", "platform", "check", "linux", "lina", "share", "dream", "now", "rain", "residents", "engine",
]);

// Named views share one SVG, so every delay is relative to the same load.
const baseTimes: Record<Message, number> = {
  hello: 0.625, work: 2, platform: 4.05, stack: 5.95,
  personal: 7.95, check: 10.25, retry: 12.25,
  linux: 14.3, boot: 16.35, browser: 18.4,
  example: 20.55,
  relay: 22.65, permissions: 24.8, logs: 26.5, search: 28.45,
  agents: 30.7, rag: 32.9,
  lina: 34.95, transfer: 37.2, teen: 39.35, broadcast: 41.7,
  voice: 44.1, devices: 46.1, speech: 48.05, contributions: 50.45,
  share: 52.45, giga: 54.35, send: 56.25, web: 57.95,
  tools: 59.85, photos: 61.75, cameras: 63.5, maps: 65.25, society: 67.2,
  dream: 69.65, now: 71.8, town: 73.95, closeup: 78.35,
  rain: 80.15, residents: 82.45, training: 84.65, horror: 86.8,
  engine: 89.25, light: 91.25, articles: 93.35, bye: 95.75,
};

// Insert a reading pause after each demo's parent bubble. Use the original
// times to decide what shifts, so a second insertion cannot move its own cue.
const demoIds = Object.keys(demos) as Demo[];
export const arrivesAt = { ...baseTimes };
for (const key of Object.keys(baseTimes) as Message[]) {
  const pauses = demoIds.reduce((ms, id) =>
    ms + (baseTimes[key] > baseTimes[demos[id].after] ? demos[id].pauseMs : 0), 0);
  arrivesAt[key] = (Math.round(baseTimes[key] * 1000) + pauses) / 1000;
}

const bubbleFont = "-apple-system,BlinkMacSystemFont,Helvetica Neue,Hiragino Sans,Yu Gothic UI,Noto Sans CJK JP,sans-serif";
// Space to the left of each bubble rect so the bottom-left iMessage tail fits cleanly.
export const leftGutter = 8;

function animation(time: number, ink: string, background: string) {
  const start = Math.round(time * 1000);
  const typingStart = Math.max(0, start - 750);
  const dots = [0, 1, 2].map(i =>
    `<circle cx="${leftGutter + 19 + 12 * i}" cy="19.5" r="3.5" opacity=".33"><animate attributeName="opacity" values=".33;.9;.33" begin="${typingStart + 20 + i * 150}ms" dur=".38s"/></circle>`
  ).join("");
  const typing = `<g class="t" fill="${ink}" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.82;1" begin="${typingStart}ms" dur="${start - typingStart}ms"/><rect x="${leftGutter}" y="1" width="62" height="37" rx="18" fill="${background}"/>${dots}</g>`;
  const enter = fadeIn(start) + `<animateTransform attributeName="transform" type="translate" values="0 5;0 0" begin="${start}ms" dur=".23s"/>`;
  return { typing, enter };
}

// The unanimated base state is invisible even on the first paint.
// Reduced motion uses separate files without any animation elements.
function fadeIn(ms: number) {
  return `<animate attributeName="opacity" from="0" to="1" begin="${ms}ms" dur=".22s" fill="freeze"/>`;
}

function advance(c: string) {
  if (c.charCodeAt(0) >= 128) return 16;
  if (" iljrtf.,!()[]{}:;'".includes(c)) return 5;
  if ("MWm".includes(c)) return 14;
  return /[A-Z]/.test(c) ? 11 : 9.4;
}

export function messageSize(key: Message) {
  const lines = messages[key];
  const padding = 14;
  const h = lines.length === 3 ? 82 : lines.length === 2 ? 60 : 38;
  const rectWidth = Math.min(352, Math.ceil(padding * 2 + Math.max(...lines.map(line =>
    [...line].reduce((n, c) => n + advance(c), 0)))));
  return { width: leftGutter + rectWidth + 2, height: h + 2, rectWidth, h };
}

function renderMessage(key: Message, theme: string, still: boolean, y: number): string {
  const lines = messages[key];
  const dark = theme === "dark";
  const padding = 14;
  const leading = 22;
  const { rectWidth, h } = messageSize(key);
  const baseline = 25;
  const title = esc(lines.join(" "));
  const text = lines.map((line, i) =>
    `<text x="${leftGutter + padding}" y="${baseline + i * leading}">${esc(line)}</text>`).join("");
  const tail = continues.has(key) ? "" :
    `<path transform="translate(0 ${h + 1})" d="M8 -16C8 -6.5 5.2 -1.6 1 0C6.4 0.6 12.6 -0.8 17.5 -5.2L22 -12Z"/>`;
  const background = dark ? "#2c2c2e" : "#e9e9eb";
  const ink = dark ? "#f5f5f7" : "#1c1c1e";
  const { typing, enter } = still ? { typing: "", enter: "" } : animation(arrivesAt[key], ink, background);
  return `<g transform="translate(0 ${y})"><title>${title}</title>${typing}<g opacity="${still ? 1 : 0}">${enter}<g fill="${background}"><rect x="${leftGutter}" y="1" width="${rectWidth}" height="${h}" rx="18"/>${tail}</g><g fill="${ink}" font-size="16" font-family="${bubbleFont}" lang="ja">${text}</g></g></g>`;
}

export type Label = { id: string; lines: string[]; x: number; width: number; height: number; after: Message };

export function labelFor(id: string, text: string, after: Message, firstInRow = true): Label {
  // Match 14px captions, leaving a small margin for platform font differences.
  const measure = (value: string) => Math.ceil([...value].reduce((sum, ch) =>
    sum + (ch.charCodeAt(0) >= 128 ? 14 : advance(ch) * 0.94), 0));
  const lines: string[] = [];
  let line = "";
  for (const ch of text) {
    if (measure(line + ch) > 296) {
      lines.push(line);
      line = "";
    }
    line += ch;
  }
  // Avoid an orphan character at the end of a long feed title.
  const last = lines.at(-1);
  if (last && measure(line) < 100) {
    const split = Math.floor([...last].length * .7);
    lines[lines.length - 1] = [...last].slice(0, split).join("");
    line = [...last].slice(split).join("") + line;
  }
  lines.push(line);
  const x = firstInRow ? leftGutter : 4;
  return { id, lines, x, width: x + Math.max(...lines.map(measure)) + 6, height: lines.length * 20 + 4, after };
}

function renderLabel(label: Label, y: number, theme: string, still: boolean) {
  const { id, width, height, x, lines, after } = label;
  const text = lines.map((line, i) =>
    `<text x="${x}" y="${16 + i * 20}">${esc(line)}</text>`).join("");
  const delay = Math.round(arrivesAt[after] * 1000) + 260;
  return `<view id="${id}" viewBox="0 ${y} ${width} ${height}"/><g transform="translate(0 ${y})" opacity="${still ? 1 : 0}" fill="${theme === "dark" ? "#0a84ff" : "#007aff"}" text-anchor="start" font-family="${bubbleFont}" font-size="14" text-decoration="underline" lang="ja">${still ? "" : fadeIn(delay)}${text}</g>`;
}

export type Frames = Record<"opening" | "satoyama" | "shiomi", string>;

// Each still WebP atlas contains consecutive 12 fps frames from the public clips.
// Discrete steps start on frame zero. The two gameplay clips loop after arrival.
function film(id: keyof Frames, uri: string, y: number, count: number, after: Message) {
  const opening = id === "opening";
  const [w, h, cols, rows] = opening ? [352, 198, 9, 8] : [364, 205, 7, 7];
  const start = Math.round(arrivesAt[after] * 1000) + 300;
  const positions = Array.from({ length: count }, (_, i) =>
    `${-(i % cols) * w} ${-Math.floor(i / cols) * h}`).join(";");
  const repeat = opening ? 'fill="freeze"' : 'repeatCount="indefinite"';
  const view = `<view id="${id}" viewBox="0 ${y} ${w + leftGutter} ${h}"/>`;
  // A nested SVG has its own SMIL time container in Chromium. A clipped
  // group keeps the reveal and the first frame on the message clock.
  return `${view}<clipPath id="crop-${id}"><rect width="${w}" height="${h}" rx="18"/></clipPath><g transform="translate(${leftGutter} ${y})" clip-path="url(#crop-${id})" opacity="0">${fadeIn(start)}<image href="${uri}" width="${w * cols}" height="${h * rows}" preserveAspectRatio="none"><animateTransform attributeName="transform" type="translate" values="${positions}" calcMode="discrete" begin="${start}ms" dur="${Math.round(count * 1000 / 12)}ms" ${repeat}/></image></g>`;
}

// GitHub constrains image width but retains the HTML height on phones.
// Fit the existing posters inside the same SVG views as the animation.
function poster(id: keyof Frames, uri: string, y: number) {
  // Only the 352 × 198 landscape within the original composite is relevant.
  if (id === "opening") {
    return `<view id="opening" viewBox="0 ${y} ${352 + leftGutter} 198"/><clipPath id="crop-opening"><rect width="352" height="198" rx="18"/></clipPath><g transform="translate(${leftGutter} ${y})" clip-path="url(#crop-opening)"><image x="-10" y="-120" width="372" height="416" preserveAspectRatio="xMidYMid meet" href="${uri}"/></g>`;
  }
  const [width, height] = [364, 205];
  return `<view id="${id}" viewBox="0 ${y} ${width + leftGutter} ${height}"/><clipPath id="crop-${id}"><rect width="${width}" height="${height}" rx="18"/></clipPath><g transform="translate(${leftGutter} ${y})" clip-path="url(#crop-${id})"><image width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" href="${uri}"/></g>`;
}

export function renderSheet(theme: string, labels: Label[], frames: Frames, still: boolean) {
  // Leave generous gaps: on narrow screens a fixed-height image can show
  // content beyond its viewBox in the letterboxed margins.
  const opening = still ? [
    poster("opening", frames.opening, 0),
    poster("satoyama", frames.satoyama, 760),
    poster("shiomi", frames.shiomi, 1250),
  ].join("") : [
    film("opening", frames.opening, 0, 72, "town"),
    film("satoyama", frames.satoyama, 760, 43, "closeup"),
    film("shiomi", frames.shiomi, 1250, 40, "horror"),
  ].join("");
  const views = (Object.keys(messages) as Message[]).map((key, i) => {
    const y = 1700 + i * 120;
    const { width, height } = messageSize(key);
    return `<view id="${key}" viewBox="0 ${y} ${width} ${height}"/>` + renderMessage(key, theme, still, y);
  });
  let offset = 1700 + views.length * 120 + 200;
  for (const label of labels) {
    views.push(renderLabel(label, offset, theme, still));
    offset += label.height + 80;
  }
  // Keep the taller views away from the captions, including on narrow phones.
  for (const id of demoIds) {
    const { after, delayMs } = demos[id];
    offset += 240;
    views.push(renderDemo(id, offset, theme, Math.round(arrivesAt[after] * 1000) + delayMs, still));
    offset += demos[id].height;
  }
  const style = still ? "" : "<style>@media(prefers-reduced-motion:reduce){.t{display:none}}</style>";
  const first = messageSize("hello");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${first.width}" height="${first.height}" viewBox="0 1700 ${first.width} ${first.height}" preserveAspectRatio="xMinYMid meet"><title>二宮 貫の作品紹介</title>${style}${opening}${views.join("\n")}</svg>`;
}
