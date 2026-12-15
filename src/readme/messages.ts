import { esc } from "../render/svg";

// Each line is laid out on a 372-unit canvas, like the opening WebP.
export const messages = {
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
export const messagePath = (key: Message, theme: string, still = false) =>
  `${sheetPath(theme, still)}#${key}`;

// A tail closes each group. A single author can send several short
// messages before an attachment or a new topic.
export const continues = new Set<Message>([
  "heron", "residents", "door", "engine", "share",
]);

// Seconds from image load. The opening WebP delivers the first four messages.
// The following messages use named views of the same SVG and share one fetch.
export const arrivesAt: Record<Message, number> = {
  heron: 9.8, rain: 11.3, residents: 13.3, training: 15.3, horror: 17.3,
  door: 20.1, footsteps: 21.8, engine: 23.6, light: 25.3,
  toolsIntro: 27.3, share: 28.9, giga: 30.6, send: 32.4, web: 34.1,
  speech: 35.9, voice: 38.0, agents: 39.8, devices: 41.8, photos: 43.6,
  cameras: 45.3, maps: 47.0, tools: 48.7, articles: 50.5, bye: 53.0,
};

function animation(time: number, ink: string, background: string) {
  const start = Math.round(time * 1000);
  const dots = [0, 1, 2].map(i =>
    `<circle cx="${29 + 12 * i}" cy="19" r="3.5" opacity=".33"><animate attributeName="opacity" values=".33;.9;.33" begin="${start - 730 + i * 150}ms" dur=".38s"/></circle>`
  ).join("");
  const typing = `<g class="t" fill="${ink}" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.82;1" begin="${start - 750}ms" dur=".75s"/><rect x="10" width="63" height="37" rx="18" fill="${background}"/>${dots}</g>`;
  // With SMIL disabled the base image is already complete. Remove the hold
  // at delivery so the default, unanimated state also survives repaint.
  const enter = `<set attributeName="opacity" to="0" begin="0s" dur="${start}ms"/><animate attributeName="opacity" from="0" to="1" begin="${start}ms" dur=".23s"/><animateTransform attributeName="transform" type="translate" values="0 5;0 0" begin="${start}ms" dur=".23s"/>`;
  return { typing, enter };
}

function advance(c: string) {
  if (c.charCodeAt(0) >= 128) return 17;
  if (" iljrtf.,!".includes(c)) return 5;
  if ("MWm".includes(c)) return 15;
  return /[A-Z]/.test(c) ? 12 : 10;
}

function renderMessage(key: Message, theme: string, still: boolean, y: number): string {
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
  return `<view id="${key}" viewBox="0 ${y} 372 76"/><g transform="translate(0 ${y + (76 - h) / 2})"><title>${title}</title>${typing}<g class="m">${enter}<g fill="${background}"><rect x="10" width="${width}" height="${h}" rx="19"/>${tail}</g><g fill="${ink}" font-size="17" font-family="sans-serif" lang="ja">${text}</g></g></g>`;
}

// Reusing one file avoids 24 independent request times. Fixed-size views
// also keep the aspect ratio stable on WebKit. Leave space between views
// so a rising bubble cannot paint into an adjacent frame.
export function renderSheet(theme: string, still = false) {
  const style = still ? "" : "<style>@media(prefers-reduced-motion:reduce){.m{transform:none!important}}</style>";
  const views = (Object.keys(messages) as Message[])
    .map((key, i) => renderMessage(key, theme, still, i * 100)).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="372" height="76" viewBox="0 0 372 76"><title>二宮 貫の作品紹介</title>${style}${views}</svg>`;
}
