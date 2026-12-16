// Compact illustrations of public projects. Durations are relative to the
// containing view. All numbers come from the public samples, not private logs.
import { el } from "../render/svg";
import { box, circle, type Drawing, group, path, text } from "./drawing";

const compact = { height: 202, delayMs: 550, pauseMs: 2750 } as const;

function panel({ color: c }: Drawing, name: string, purpose: string, height: number = compact.height) {
  return box(1, 1, 370, height - 2, 18, c.panel, c.hair)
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

// E2B Linux environment: instant boot into a standard Linux VM running both Terminal and Chrome.
function linuxEnv(pen: Drawing) {
  const { color: c, animate, show, trace, still } = pen;
  const height = 236;
  // Step 1: Booting spinner & fast divider sweep -> crisp "起動完了" badge.
  const bootingDot = show(circle(31, 58.5, 4, c.sub), 100, 120, 0, 680);
  const readyDot = show(circle(31, 58.5, 4, c.blue), 680, 180, 0);
  const bootPulse = still ? "" : el("circle", {
    cx: 31, cy: 58.5, r: 4, fill: "none", stroke: c.blue, "stroke-width": 1.6, opacity: 0,
  }, animate("r", "4;12", 680, 420) + animate("opacity", "0;.85;0", 680, 420));
  const spinner = circle(281, 58.5, 5.5, c.hair)
    + path("M281 53a5.5 5.5 0 0 1 5.5 5.5", c.blue, 1.8, "none",
      animate("transform", "0 281 58.5;360 281 58.5", 120, 560, "rotate"));
  const bootingBadge = show(spinner + text(344, 63, "起動中...", 12.5, c.sub, 550, "end"), 120, 140, 0, 660);
  const bootSweep = show(trace("M17 75H355", 140, 480, c.blue, 2), 140, 40, 0, 760);
  const readyBadge = show(
    box(262, 47, 84, 23, 11.5, c.blue) + text(312, 63, "起動完了", 12.5, c.inverse, 650),
    680, 200, 2,
  ) + trace("M273 58.5l2.8 2.8 5.4-5.6", 740, 200, c.inverse, 1.85);

  const vmFrame = box(16, 42, 340, 178, 13, c.tile, c.hair)
    + path("M17 75H355", c.hair)
    + bootingDot + readyDot + bootPulse
    + text(43, 63.5, "Linux マシン", 13.5, c.ink, 650, "start")
    + bootingBadge + bootSweep + readyBadge;

  // Step 2a: Terminal window running a shell command and saving a file.
  const winDots = (x: number) =>
    [0, 1, 2].map(i => circle(x + i * 8, 96, 2.3, c.line)).join("");
  const termBase = box(26, 84, 155, 126, 10, c.panel, c.hair)
    + winDots(37) + text(64, 100.5, "Terminal", 12.5, c.ink, 650, "start")
    + path("M27 108H180", c.hair);
  const termRun = show(
    text(36, 129, "$", 12.5, c.blue, 700, "start")
      + text(48, 129, "python run.py", 12, c.ink, 550, "start"),
    1180, 240, 3,
  )
    + show(trace("M36 144H168", 1440, 360, c.blue, 2), 1440, 40, 0, 1880)
    + show(text(36, 155, "out.csv を保存", 12, c.sub, 500, "start"), 1660, 260, 3)
    + show(
      box(36, 171, 135, 26, 8, c.tint)
        + text(63, 188.5, "コマンド実行完了", 12, c.blue, 650, "start"),
      1920, 260, 3,
    )
    + trace("M48 184l2.8 2.8 5.2-5.4", 2000, 200, c.blue, 1.8);
  const terminal = show(termBase, 900, 280, 5) + termRun;

  // Step 2b: Chrome window opening a page and clicking an interactive button.
  const chromeBase = box(191, 84, 155, 126, 10, c.panel, c.hair)
    + winDots(202) + text(229, 100.5, "Chrome", 12.5, c.ink, 650, "start")
    + path("M192 108H345", c.hair)
    + box(200, 114, 137, 20, 10, c.tile, c.hair)
    + circle(210, 124, 2.6, c.teal);
  const miniBars = box(208, 170, 44, 23, 5, c.panel, c.hair)
    + box(215, 181, 6, 8, 2, c.bar)
    + box(225, 176, 6, 13, 2, c.teal)
    + box(235, 173, 6, 16, 2, c.blue);
  const pageView = box(200, 140, 137, 61, 8, c.tile, c.hair)
    + box(208, 148, 72, 7, 3.5, c.dot)
    + box(208, 159, 106, 5, 2.5, c.hair)
    + miniBars;
  const cursorShape = el("path", {
    d: "M0 0L0 11L3.2 8.4L5.4 13L7.2 12.1L5 7.6L9 7.6Z",
    fill: c.ink, stroke: c.tile, "stroke-width": 1.2,
  });
  const cursor = still
    ? group(318, 184, cursorShape)
    : el("g", { opacity: 0 },
      animate("opacity", "0;1", 1780, 180)
        + el("g", { transform: "translate(232 158)" },
          animate("transform", "232 158;318 184", 1820, 400, "translate") + cursorShape));
  const clickRipple = still ? "" : el("circle", {
    cx: 316, cy: 186, r: 3, fill: "none", stroke: c.blue, "stroke-width": 1.6, opacity: 0,
  }, animate("r", "3;13", 2240, 380) + animate("opacity", "0;.85;0", 2240, 380));
  const chromeRun = show(text(218, 128, "example.com", 11.5, c.sub, 500, "start"), 1300, 240, 2)
    + show(trace("M204 136H333", 1360, 280, c.blue, 1.6), 1360, 40, 0, 1720)
    + show(pageView, 1560, 280, 4)
    + show(box(259, 171, 70, 22, 7, c.tint) + text(294, 186, "操作する", 11.5, c.blue, 600), 1560, 240, 2, 2280)
    + show(box(259, 171, 70, 22, 7, c.blue) + text(294, 186, "操作完了", 11.5, c.inverse, 650), 2260, 200, 0)
    + clickRipple + cursor;
  const chrome = show(chromeBase, 1020, 280, 5) + chromeRun;

  return panel(pen, "E2B", "Linux環境の例", height) + vmFrame + terminal + chrome;
}

export const workDemos = {
  review: {
    ...compact, after: "personal", draw: review,
    detail: "タスクの追加を途中で止めた例。結果が分からなければ、人がタスク一覧を確認してから会話に戻ります。",
  },
  e2b: {
    height: 236, delayMs: 550, pauseMs: 2950, after: "boot", draw: linuxEnv,
    detail: "E2BでLinuxマシンを起動する例。起動完了後、同じマシンの中でTerminalからコマンドを実行し、Chromeを開いて画面を操作します。",
  },
  mail: {
    ...compact, after: "relay", draw: mail,
    detail: "僕のAIから「この変更、そっちでも動く？」と聞くと、中継サーバーを通じて相手のAIから「こっちでも動きました！」と返ってくる例です。",
  },
  trace: {
    ...compact, after: "logs", draw: traceSearch,
    detail: "模擬ログ100万件を「timeout」で検索すると7,327件。最初の1件はgatewayで起きたタイムアウトで、処理に5,692ミリ秒かかっています。",
  },
} as const;
