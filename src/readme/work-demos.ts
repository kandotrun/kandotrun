// Compact illustrations of public projects. Durations are relative to the
// containing view. All numbers come from the public samples, not private logs.
import { el } from "../render/svg";
import { box, circle, type Drawing, path, text } from "./drawing";

const compact = { height: 202, delayMs: 550, pauseMs: 2750 } as const;

function panel({ color: c }: Drawing, name: string, purpose: string) {
  return box(1, 1, 370, compact.height - 2, 20, c.panel, c.hair)
    + text(18, 28, name, 15, c.ink, 700, "start")
    + text(354, 28, purpose, 13, c.sub, 500, "end");
}

// A stopped request may already have changed state. The user checks the
// destination and acknowledges the result, without running the tool again.
function review(pen: Drawing) {
  const { color: c, show, trace } = pen;
  return panel(pen, "by-human", "タスク追加の例")
    + show(box(18, 43, 336, 39, 12, c.tile, c.hair)
      + text(32, 68, "明日の打ち合わせをタスクに追加して", 15, c.ink, 550, "start"), 160)
    + trace("M34 82V151", 525, 1230, c.line)
    + show(circle(34, 111, 10, c.muted) + box(30, 107, 8, 8, 2, c.sub)
      + text(56, 116, "途中で停止", 15, c.ink, 600, "start"), 845)
    + show(text(340, 116, "追加できたか不明", 14, c.sub, 520, "end"), 1230)
    + show(circle(34, 157, 10, c.blue)
      + text(56, 155, "タスク一覧を人が確認", 15, c.ink, 650, "start")
      + text(56, 180, "自動で再実行せず、会話に戻る", 14, c.sub, 500, "start"), 1910)
    + trace("M29.5 157l3 3.2 6-6.5", 2260, 260, c.bg, 1.9);
}

function mail(pen: Drawing) {
  const { color: c, show, trace, signal } = pen;
  const node = (x: number, width: number, label: string) =>
    box(x, 87, width, 43, 12, c.tile, c.hair) + text(x + width / 2, 114, label, 14, c.ink, 600);
  const outward = "M100 102H156M216 102H272";
  const home = "M272 116H216M156 116H100";
  return panel(pen, "We Are Agents", "別々のPCでのやり取り")
    + node(16, 84, "僕のAI") + node(156, 60, "中継") + node(272, 84, "相手のAI")
    + show(box(17, 43, 241, 34, 16, c.tint) + text(137, 65, "この変更、そっちでも動く？", 15, c.ink), 120, 300, 0, undefined, -5)
    + trace(outward, 490, 740, c.blue) + signal(outward, 490, 820, 3.5)
    + trace("M150 98l6 4-6 4M266 98l6 4-6 4", 1200, 160, c.blue)
    + show(box(152, 143, 203, 37, 17, c.bubble) + text(254, 167, "こっちでも動きました！", 15, c.ink), 1550, 310, 0, undefined, 5)
    + trace(home, 1870, 760, c.teal) + signal(home, 1870, 820, 3.5)
    + trace("M222 112l-6 4 6 4M106 112l-6 4 6 4", 2600, 160, c.teal);
}

// Traceglass text view → 1m demo → search "timeout" → first result.
function traceSearch(pen: Drawing) {
  const { color: c, show, trace } = pen;
  return panel(pen, "Traceglass", "模擬ログ 100万件")
    + box(17, 44, 338, 40, 11, c.tile, c.hair)
    + path("M41 63a6 6 0 1 1-12 0 6 6 0 1 1 12 0M39.5 67.5l5 5", c.sub, 1.7)
    + show(text(55, 70, "time", 16, c.ink, 550, "start"), 330, 140, 0, 660)
    + show(text(55, 70, "timeout", 16, c.ink, 550, "start"), 800, 150, 0)
    + trace("M56 76H112", 960, 270)
    + show(text(340, 70, "7,327 件", 16, c.blue, 650, "end"), 1240, 260)
    + show(text(20, 110, "最初に一致したログ", 13, c.sub, 500, "start")
      + text(352, 110, "00:00:03.301", 13, c.sub, 500, "end"), 1640, 280)
    + show(box(17, 123, 338, 60, 11, c.tile, c.hair)
      + text(31, 145, "gateway", 15, c.ink, 650, "start")
      + text(341, 145, "5,692 ms", 14, c.ink, 500, "end")
      + text(31, 169, "Upstream request timeout", 14.5, c.sub, 500, "start"), 2050, 355);
}

// Reframe PO-1042, clause 4.2, before and after the sample revision.
function revision(pen: Drawing) {
  const { color: c, show, animate, still } = pen;
  const bar = (y: number, count: number, t: number, fill: string) =>
    show(text(18, y + 13, count === 62 ? "変更前" : "変更後", 14, c.ink, 560, "start")
      + box(83, y, 188, 15, 5, c.muted)
      + el("rect", { x: 83, y, width: still ? 188 * count / 620 : 0, height: 15, rx: 5, fill },
        animate("width", "0;" + (188 * count / 620), t, 690))
      + text(354, y + 13, count + " 個", 14.5, c.ink, 600, "end"), t, 200, 0);
  return panel(pen, "Reframe", "架空の注文 620個")
    + text(18, 60, "抜き取り検査から全数検査へ", 16, c.ink, 600, "start")
    + bar(78, 62, 350, c.line) + bar(111, 620, 1150, c.blue)
    + path("M18 145H354", c.hair)
    + show(text(18, 176, "生産管理は納期を確認", 14, c.ink, 530, "start"), 2020)
    + show(text(354, 176, "品質保証は検査票を確認", 14, c.blue, 600, "end"), 2350);
}

export const workDemos = {
  review: {
    ...compact, after: "personal", draw: review,
    detail: "タスクの追加を途中で止めた例。結果が分からなければ、人がタスク一覧を確認してから会話に戻ります。",
  },
  mail: {
    ...compact, after: "relay", draw: mail,
    detail: "僕のAIから「この変更、そっちでも動く？」と聞くと、中継サーバーを通じて相手のAIから「こっちでも動きました！」と返ってくる例です。",
  },
  trace: {
    ...compact, after: "logs", draw: traceSearch,
    detail: "模擬ログ100万件を「timeout」で検索すると7,327件。最初の1件はgatewayで起きたタイムアウトで、処理に5,692ミリ秒かかっています。",
  },
  revision: {
    ...compact, after: "spec", draw: revision,
    detail: "架空の注文で検査対象が62個から全620個に変わり、生産管理が納期を、品質保証が検査票を再確認する例です。",
  },
} as const;
