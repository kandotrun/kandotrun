import { esc } from "../render/svg";

// Each line is laid out on a 372-unit canvas, like the opening WebP.
export const messages = {
  hello: ["こんにちは、二宮 貫です！"],
  town: ["いま広島で、Mac向けの箱庭ゲーム", "「里山」を作ってます"],
  bridge: ["真ん中の橋、見えますか？"],
  closeup: ["近くで見るとこんな感じです"],
  heron: ["このサギ、川の小魚を捕るんですよ"],
  rain: ["雨が降って、洞窟で最初の一滴が", "落ちるまでの時間も、土の湿り具合で", "変わるんです"],
  residents: ["橋を渡ってる住民の次の行動は、", "空腹や喉の渇きに応じて", "自作のAIが選んでます"],
  training: ["行動はシミュレーションで学習", "会話には既存の言語モデルを使ってます"],
  horror: ["もうひとつ、ブラウザで遊べる", "「水底の声」というホラーも作りました"],
  door: ["これ、電話に出ると扉の向こうに", "昔の台所が現れるんです"],
  footsteps: ["通話中だけ部屋がつながって、", "向こうから足音が近づいてくる"],
  engine: ["両方の部屋を同時に描くエンジンは", "WebGL 2で自作しました"],
  light: ["光が壁や床で2回反射するところまで", "Embree 4で先に計算してます"],
  toolsIntro: ["ゲームのほかにも、ブラウザで使える", "道具をいくつか作ってます"],
  share: ["AIで作ったHTML、特定の人にだけ", "見せたいことありませんか？"],
  giga: ["ギガサイト便なら、パスワード付きの", "URLでそのまま渡せます"],
  send: ["ファイルを送るならsend.", "名前ごと手元で暗号化します"],
  web: ["テキストの共有や、みんなで次に", "何をするか決める投票ツールも"],
  speech: ["「辛いラーメン」の「辛い」は", "「つらい」じゃなくて「からい」", "読みを推定するモデルも作ってます"],
  voice: ["逆に、話した言葉を文字にして", "AIへの指示にするのがVoice2Agent"],
  agents: ["法令や天気をAIで調べられるように", "11のMCPサーバーをmcp-hubに", "まとめてます"],
  devices: ["AI同士をつないだり、iPhoneから", "話しかけたりもできます"],
  photos: ["横向きに撮った写真の向きを", "自動で直すのがKururi AI"],
  cameras: ["車載カメラ6台分の映像を", "同時に再生するものも作りました"],
  maps: ["旅の記録を残すなら{TRAC}", "移動履歴を地図で見るならlife-atlas"],
  tools: ["MacのFinderからCloudflare R2を", "開けるようにしたのがr2-mountain"],
  articles: ["どう作ったかはZennにも書いてます"],
  bye: ["ここまで見てくれてありがとう！"],
} as const;
export type Message = keyof typeof messages;
export const sheetPath = (theme: string, still = false) =>
  `assets/generated/chat${still ? "-still" : ""}-${theme}.svg`;
// A tail closes each group. A single author can send several short
// messages before an attachment or a new topic.
export const continues = new Set<Message>([
  "hello", "bridge", "heron", "residents", "door", "engine", "share",
]);

// Named views share one SVG, so every delay is relative to the same load.
export const arrivesAt: Record<Message, number> = {
  hello: 0.625, town: 2, bridge: 6.25, closeup: 8.125,
  heron: 9.8, rain: 11.3, residents: 13.3, training: 15.3, horror: 17.3,
  door: 20.1, footsteps: 21.8, engine: 23.6, light: 25.3,
  toolsIntro: 27.3, share: 28.9, giga: 30.6, send: 32.4, web: 34.1,
  speech: 35.9, voice: 38.0, agents: 39.8, devices: 41.8, photos: 43.6,
  cameras: 45.3, maps: 47.0, tools: 48.7, articles: 50.5, bye: 53.0,
};

function animation(time: number, ink: string, background: string) {
  const start = Math.round(time * 1000);
  const typingStart = Math.max(0, start - 750);
  const dots = [0, 1, 2].map(i =>
    `<circle cx="${29 + 12 * i}" cy="19" r="3.5" opacity=".33"><animate attributeName="opacity" values=".33;.9;.33" begin="${typingStart + 20 + i * 150}ms" dur=".38s"/></circle>`
  ).join("");
  const typing = `<g class="t" fill="${ink}" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.82;1" begin="${typingStart}ms" dur="${start - typingStart}ms"/><rect x="10" width="63" height="37" rx="18" fill="${background}"/>${dots}</g>`;
  const enter = fadeIn(start) + `<animateTransform attributeName="transform" type="translate" values="0 5;0 0" begin="${start}ms" dur=".23s"/>`;
  return { typing, enter };
}

// The unanimated base state is invisible even on the first paint.
// Reduced motion uses separate files without any animation elements.
function fadeIn(ms: number) {
  return `<animate attributeName="opacity" from="0" to="1" begin="${ms}ms" dur=".22s" fill="freeze"/>`;
}

function advance(c: string) {
  if (c.charCodeAt(0) >= 128) return 17;
  if (" iljrtf.,!".includes(c)) return 5;
  if ("MWm".includes(c)) return 15;
  return /[A-Z]/.test(c) ? 12 : 10;
}

function renderMessage(key: Message, theme: string, still: boolean, y: number, slot = 76): string {
  const lines = messages[key];
  const dark = theme === "dark";
  const padding = 13;
  const leading = lines.length === 3 ? 22 : 24;
  const h = lines.length === 3 ? 76 : lines.length === 2 ? 64 : 40;
  const baseline = lines.length === 3 ? 22 : 26;
  const width = Math.min(360, padding * 2 + Math.max(...lines.map(line =>
    [...line].reduce((n, c) => n + advance(c), 0))));
  const title = esc(lines.join(" "));
  const text = lines.map((line, i) =>
    `<text x="${10 + padding}" y="${baseline + i * leading}">${esc(line)}</text>`).join("");
  const tail = continues.has(key) ? "" :
    `<path transform="translate(0 ${h})" d="M10 -20C10 -9 10 -4 2 -1C10 1 16 -2 21 -6L27 -14Z"/>`;
  const background = dark ? "#262c35" : "#eff1f4";
  const ink = dark ? "#edf1f5" : "#1d2128";
  const { typing, enter } = still ? { typing: "", enter: "" } : animation(arrivesAt[key], ink, background);
  return `<g transform="translate(0 ${y + (slot - h) / 2})"><title>${title}</title>${typing}<g opacity="${still ? 1 : 0}">${enter}<g fill="${background}"><rect x="10" width="${width}" height="${h}" rx="19"/>${tail}</g><g fill="${ink}" font-size="17" font-family="sans-serif" lang="ja">${text}</g></g></g>`;
}

export type Label = { id: string; lines: string[]; width: number; height: number; after: Message };

export function labelFor(id: string, text: string, after: Message): Label {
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
  return { id, lines, width: Math.max(...lines.map(measure)) + 12, height: lines.length * 20 + 6, after };
}

function renderLabel(label: Label, y: number, theme: string, still: boolean) {
  const { id, width, height, lines, after } = label;
  const text = lines.map((line, i) =>
    `<text x="${width / 2}" y="${18 + i * 20}">${esc(line)}</text>`).join("");
  const delay = Math.round(arrivesAt[after] * 1000) + 260;
  return `<view id="${id}" viewBox="0 ${y} ${width} ${height}"/><g transform="translate(0 ${y})" opacity="${still ? 1 : 0}" fill="${theme === "dark" ? "#58a6ff" : "#0969da"}" text-anchor="middle" font-family="sans-serif" font-size="14" text-decoration="underline" lang="ja">${still ? "" : fadeIn(delay)}${text}</g>`;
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
  const view = opening ? "" : `<view id="${id}" viewBox="0 ${y} ${w} ${h}"/>`;
  // A nested SVG has its own SMIL time container in Chromium. A clipped
  // group keeps the reveal and the first frame on the message clock.
  return `${view}<clipPath id="crop-${id}"><rect width="${w}" height="${h}"/></clipPath><g transform="translate(${opening ? 10 : 0} ${y})" clip-path="url(#crop-${id})" opacity="0">${fadeIn(start)}<image href="${uri}" width="${w * cols}" height="${h * rows}" preserveAspectRatio="none"><animateTransform attributeName="transform" type="translate" values="${positions}" calcMode="discrete" begin="${start}ms" dur="${Math.round(count * 1000 / 12)}ms" ${repeat}/></image></g>`;
}

// GitHub constrains image width but retains the HTML height on phones.
// Fit the existing posters inside the same SVG views as the animation.
function poster(id: keyof Frames, uri: string, y: number) {
  const [width, height] = id === "opening" ? [372, 416] : [364, 205];
  return `<view id="${id}" viewBox="0 ${y} ${width} ${height}"/><image y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" href="${uri}"/>`;
}

export function renderSheet(theme: string, labels: Label[], frames: Frames, still: boolean) {
  // Leave generous gaps: on narrow screens a fixed-height image can show
  // content beyond its viewBox in the letterboxed margins.
  const opening = still ? [
    poster("opening", frames.opening, 0),
    poster("satoyama", frames.satoyama, 760),
    poster("shiomi", frames.shiomi, 1250),
  ].join("") : [
    '<view id="opening" viewBox="0 0 372 416"/>',
    renderMessage("hello", theme, false, 3, 40),
    renderMessage("town", theme, false, 48, 64),
    film("opening", frames.opening, 120, 72, "town"),
    renderMessage("bridge", theme, false, 326, 40),
    renderMessage("closeup", theme, false, 371, 40),
    film("satoyama", frames.satoyama, 760, 43, "closeup"),
    film("shiomi", frames.shiomi, 1250, 40, "horror"),
  ].join("");
  const views = (Object.keys(messages) as Message[]).slice(4).map((key, i) => {
    const y = 1700 + i * 100;
    return `<view id="${key}" viewBox="0 ${y} 372 76"/>` + renderMessage(key, theme, still, y);
  });
  let offset = 4200;
  for (const label of labels) {
    views.push(renderLabel(label, offset, theme, still));
    offset += label.height + 80;
  }
  const style = still ? "" : "<style>@media(prefers-reduced-motion:reduce){.t{display:none}}</style>";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="372" height="76" viewBox="0 1700 372 76"><title>二宮 貫の作品紹介</title>${style}${opening}${views.join("\n")}</svg>`;
}
