// Inline vector demonstrations. Every begin time is on the parent SVG clock.
// No live requests, customer data, or embedded scripts are needed at view time.
import { el, esc } from "../render/svg";

export const demoSize = { width: 372, height: 338 };
export const demoPauseMs = 6260;
const monthlySales = [12, 18, 15, 24] as const; // Sample amounts in 10,000 yen.
export const demos = {
  sales: {
    after: "stack", delayMs: 770, tag: "架空の売上データ",
    prompt: "このCSV、月ごとのグラフにして！",
    detail: "架空の売上データを月ごとに集計して棒グラフにしました。"
      + monthlySales.map((value, i) => `${i + 1}月は${value}万円`).join("、") + "です。",
    reply: "4月の売上は24万円で、1月の2倍です！",
  },
  holidays: {
    after: "agents", delayMs: 780, tag: "MCPの使用例",
    prompt: "2027年のGW、有休取るならいつ？",
    detail: "土日祝は休みで、有休は1日。曜日と祝日のMCPで、休みに挟まれた平日を探します。",
    reply: "4/30（金）なら、4/29〜5/5で7連休！",
  },
} as const;
export type Demo = keyof typeof demos;

function palette(dark: boolean) {
  return dark ? {
    bg: "#0d1117", panel: "#151a21", hair: "#2b3440", ink: "#f1f5fa", sub: "#a5b1bf",
    line: "#4a5766", muted: "#262f39", solid: "#e8edf3", inverse: "#151c24", tile: "#202933",
    blue: "#80bcff", teal: "#8dd8ea", bar: "#6994b8", tint: "#1c3143", bubble: "#262c35", dot: "#48576b",
  } : {
    bg: "#fff", panel: "#f8f9fb", hair: "#dfe4eb", ink: "#171e28", sub: "#536274",
    line: "#a0b0bf", muted: "#e8edf3", solid: "#222b36", inverse: "#fff", tile: "#fff",
    blue: "#0969da", teal: "#007e95", bar: "#5f87ad", tint: "#e0ecf9", bubble: "#eff1f4", dot: "#b9c8d9",
  };
}

const group = (x: number, y: number, body: string) => el("g", { transform: `translate(${x} ${y})` }, body);
const circle = (cx: number, cy: number, r: number, fill: string) => el("circle", { cx, cy, r, fill });
const box = (x: number, y: number, width: number, height: number, rx: number, fill: string, stroke?: string) =>
  el("rect", { x, y, width, height, rx, fill, stroke });
const path = (d: string, stroke: string, width = 1, fill = "none", body?: string) =>
  el("path", { d, stroke, "stroke-width": width, fill }, body);
const text = (x: number, y: number, value: string | number, size: number, fill: string, weight = 500, anchor = "middle") =>
  el("text", { x, y, fill, "font-size": size, "font-weight": weight, "text-anchor": anchor }, esc(value));

// Unlike the moving version, a still contains only the final state. In particular,
// it must not paint the typing indicator or the working day under the PTO marker.
function drawing(theme: string, startMs: number, still: boolean) {
  const color = palette(theme === "dark");
  function timing(t: number, duration: number) {
    return { begin: `${startMs + t}ms`, dur: `${duration}ms`, fill: "freeze" };
  }
  function animate(name: string, values: string, t: number, duration: number, type?: "translate" | "rotate") {
    if (still) return "";
    const ease = values.split(";").length === 2 && name !== "stroke-dashoffset" && type !== "rotate";
    return el(type ? "animateTransform" : "animate", {
      attributeName: name, type, values, ...timing(t, duration),
      ...(ease ? { calcMode: "spline", keyTimes: "0;1", keySplines: ".22 .76 .28 1" } : {}),
    });
  }
  function show(content: string, t: number, duration = 340, dy = 5, until?: number, dx = 0) {
    if (still) return until === undefined ? content : "";
    return el("g", { opacity: 0 },
      animate("opacity", "0;1", t, duration)
      + (dx || dy ? animate("transform", `${dx} ${dy};0 0`, t, duration, "translate") : "")
      + (until === undefined ? "" : animate("opacity", "1;0", until, 160))
      + content);
  }
  function trace(d: string, t: number, duration: number, stroke = color.blue, width = 1.65) {
    if (still) return path(d, stroke, width);
    return el("path", {
      d, stroke, "stroke-width": width, fill: "none", opacity: 0, pathLength: 100,
      "stroke-dasharray": "100 100", "stroke-dashoffset": 100,
    }, animate("opacity", "0;1", t, 50) + animate("stroke-dashoffset", "100;0", t, duration));
  }
  function signal(d: string, t: number, duration: number, r = 2.7) {
    if (still) return "";
    return el("circle", { r, fill: color.blue, opacity: 0 },
      animate("opacity", "0;1;1;1;1;0", t, duration)
      + el("animateMotion", { path: d, ...timing(t, duration) }));
  }
  return { color, still, animate, show, trace, signal };
}
type Drawing = ReturnType<typeof drawing>;

function tool(label: string, x: number, t: number, done: number, { color: c, show, trace, animate, signal }: Drawing) {
  const spinner = circle(21, 14.5, 6.8, c.muted) + path("M21 8a6.5 6.5 0 0 1 6.5 6.5", c.blue, 2, "none",
    animate("transform", "0 21 14.5;720 21 14.5", t, done - t, "rotate"));
  const check = circle(21, 14.5, 7.6, c.blue) + trace("M17.6 14.5l2.2 2.4 4.9-5.1", done, 260, c.bg, 1.75);
  const chip = box(0, 0, 121, 29, 14.5, c.tile, c.hair) + text(39, 19.6, label, 13, c.ink, 550, "start")
    + show(spinner, t, 100, 0, done - 90) + show(check, done, 140, 0);
  const wire = x < 186 ? "M60.5 29v5q0 7 7 7h10" : "M60.5 29v5q0 7 -7 7h-10";
  return group(x, 130, show(chip, t, 300, 3) + show(path(wire, c.line, 1.1), t + 395, 340, 0, 3920)
    + signal(wire, done - 120, 400, 2.6));
}

function holidays(pen: Drawing) {
  const { color: c, animate, show, trace, signal, still } = pen;
  let scene = show(text(186, 117.5, "土日祝は休み・有休は1日", 12.5, c.sub), 535, 330, 2);
  scene += tool("曜日を確認", 45, 925, 2000, pen) + tool("祝日を確認", 206, 1100, 2750, pen);
  const dates = ["4/29", "4/30", "5/1", "5/2", "5/3", "5/4", "5/5"];
  dates.forEach((date, i) => {
    const weekday = "木金土日月火水"[i]!;
    const weekend = weekday === "土" || weekday === "日";
    const leave = date === "4/30";
    const tile = (fill: string, ink: string, label: string, accent: string) =>
      box(0, 0, 43.5, 65, 9.5, fill) + text(21.75, 19, date, 14, ink, 650)
      + text(21.75, 38, weekday, 13.5, ink) + text(21.75, 56, label, 12, accent, 620);
    let day = still ? "" : box(0, 0, 43.5, 65, 9.5, c.tile, c.hair) + text(21.75, 19, date, 14, c.ink, 650)
      + show(text(21.75, 38, weekday, 13.5, c.sub), 2050 + i * 50, 250, 3);
    if (leave) {
      const hot = "#ffbe70", ink = "#341f0c";
      day += show(text(21.75, 56, "平日", 12, c.sub), 3030, 200, 1, 4150);
      day += show(el("rect", { x: -2, y: -2, width: 47.5, height: 69, rx: 11.5, fill: "none",
        stroke: hot, "stroke-width": 1.8, "stroke-dasharray": "3 4" }), 3400, 200, 0, 4190);
      day += show(tile(hot, ink, "有休", ink), 4110, 300, -7);
      if (!still) day += el("circle", { cx: 21.75, cy: 48, r: 8, fill: "none", stroke: c.blue, "stroke-width": 1.5, opacity: 0 },
        animate("r", "6;20", 4040, 520) + animate("opacity", "0;.85;0", 4040, 540));
    } else {
      day += show(tile(c.tint, c.ink, weekend ? "土日" : "祝日", c.blue), (weekend ? 2160 : 2770) + i * 57, 300, 2);
    }
    scene += group(18 + i * 48, 177, show(day, 1500 + i * 52, 320, 6));
  });
  // Bridge Friday only after identifying both weekends and public holidays.
  scene += trace("M22 249v2q0 6 6 6H43", 3180, 380) + trace("M350 249v2q0 6-6 6H132", 3180, 580)
    + trace("M43 257H132", 4210, 370) + signal("M22 257H350", 4370, 860, 3.3);
  return scene + show(box(152.5, 245, 67, 24, 12, c.blue) + text(186, 262.3, "7連休", 14, c.bg, 700), 4830, 365, 4);
}

function sales({ color: c, animate, show, trace, signal, still }: Drawing) {
  let scene = "";
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 8; j++) {
      if ((i % 2 === 0 && j % 2 === 0 || i === 25 || i === 0) && !(j === 0 && i > 13)) {
        scene += circle(20 + i * 13.25, 119 + j * 16, .72, c.dot);
      }
    }
  }
  scene = show(el("g", { opacity: .58 }, scene), 500, 500, 0);
  let file = path("M-19 -24H7L19 -12V23Q19 27 14 27H-15Q-19 27 -19 23Z", c.line, 1.2, c.tile)
    + path("M7 -24V-15Q7 -12 10 -12H19", c.line, 1.2, c.muted);
  for (const i of [0, 1, 2, 3]) {
    const y = i * 7 - 3;
    file += trace(`M-12 ${y}H-6M-1 ${y}H${i === 3 ? 7 : 12}`, 780 + 85 * i, 280, c.sub, 1.6);
  }
  scene += group(50, 178, show(file, 620, 350, 7)) + show(text(50, 229, "売上.csv", 13, c.ink, 550), 910, 320, 4);
  const input = "M69 179H108";
  scene += trace(input, 1120, 490, c.line, 1.1);
  for (const i of [0, 1, 2, 3]) scene += signal(input, 1120 + i * 285, 560, 2.85);

  // Assemble the execution environment, then draw its terminal prompt.
  for (const i of [0, 1, 2]) {
    const fill = [c.tile, c.tint, c.solid][i]!;
    const line = [c.line, c.blue, c.solid][i]!;
    let slab = path("M-37 -1V5L0 24L37 5V-1Z", line, 1.1, fill) + path("M-37 -1L0 -20L37 -1L0 18Z", line, 1.25, fill);
    if (i < 2) {
      slab += path("M-18 -2L-2 -10M-18 3L8 -10M-18 8L18 -10M-8 8L18 -5M2 8L18 0", line, .68);
    } else {
      slab += trace("M-12 -6L-2 -1L-12 4M2 4H13", 1960, 540, c.inverse, 2.5);
    }
    for (const j of [0, 1, 2]) slab += circle(20 + j * 5, 10 - j * 2.55, 1.2, i === 2 ? c.inverse : c.blue);
    scene += group(146, 192 - i * 15, show(slab, 1250 + 240 * i, 480, -14));
  }
  scene += show(text(146, 236, "コードを実行", 13, c.ink, 600), 1640, 420)
    + show(trace("M110 245H182", 2000, 1180, c.blue, 2.25), 1990, 100, 0, 3680)
    + show(text(146, 254, "月別に集計", 12, c.blue, 600), 3760, 320, 2);
  const output = "M183 179H207Q214 179 214 186V205Q214 212 221 212H347";
  scene += trace(output, 2850, 950, c.line, 1.05) + signal(output, 2940, 1540, 3)
    + show(text(286, 126, "売上（万円）", 13, c.ink, 550), 2850, 330, 2);
  for (const y of [188, 164]) {
    scene += show(el("path", { d: `M223 ${y}H345`, stroke: c.hair, "stroke-width": 1.2, "stroke-dasharray": "3 4" }), 3020, 220, 0);
  }
  monthlySales.forEach((amount, i) => {
    const x = 238 + i * 30, h = amount * 2.6, t = 3420 + i * 260;
    const fill = i === 3 ? c.blue : i === 0 ? c.teal : c.bar;
    scene += el("rect", { x: x - 10, y: still ? 212 - h : 212, width: 20, height: still ? h : 0, rx: 4, fill },
      animate("height", `0;${h}`, t, 680) + animate("y", `212;${212 - h}`, t, 680));
    scene += show(text(x, 206 - h, amount, 14, c.ink, 670), t + 360, 380)
      + show(text(x, 231, `${i + 1}月`, 12.5, c.sub, 520), 3040 + i * 100, 250, 4);
  });
  return scene + show(box(248, 240, 73, 24, 12, c.tint) + text(284.5, 257, "1月の2倍", 12.5, c.blue, 620), 4770, 380, 4);
}

export function renderDemo(id: Demo, y: number, theme: string, startMs: number, still: boolean) {
  const pen = drawing(theme, startMs, still);
  const { color: c, show, animate } = pen;
  const { tag, prompt, reply } = demos[id];
  const { width, height } = demoSize;
  const mark = [0, 90, 180, 270].map(angle => el("g", { transform: `rotate(${angle})` },
    path("M-1 -2L-1 -8A2 2 0 0 1 3 -8V-5L6 -5", c.blue, 1.85))).join("");
  const header = box(1, 1, width - 2, height - 2, 21, c.panel, c.hair)
    + group(26, 24, el("g", {}, animate("transform", "-110 0 0;0 0 0", 0, 950, "rotate") + mark))
    + text(44, 29, "AIエージェント", 14, c.ink, 650, "start")
    + text(354, 29, tag, 12.5, c.sub, 500, "end") + path("M17 45H355", c.hair);
  const question = box(60, 59, 292, 41, 19, c.solid)
    + path("M340 92Q344 100 357 99Q352 96 352 84Z", "none", 1, c.solid)
    + text(206, 85.2, prompt, 16, c.inverse);
  const typing = box(17, 285, 53, 30, 15, c.bubble) + [0, 1, 2].map(i =>
    el("circle", { cx: 33 + i * 10.5, cy: 300, r: 3, fill: c.ink, opacity: .28 },
      animate("opacity", ".28;1;.28", 4920 + i * 105, 390))).join("");
  const answer = box(17, 281, 313, 41, 19, c.bubble)
    + path("M30 314Q24 322 11 321Q17 318 17 306Z", "none", 1, c.bubble) + text(173.5, 307, reply, 16, c.ink);
  const reveal = still ? "" : el("animate", {
    attributeName: "opacity", from: 0, to: 1, begin: `${startMs}ms`, dur: "300ms", fill: "freeze",
  }) + animate("transform", "0 4;0 0", 0, 300, "translate");
  const content = reveal + header + show(question, 180, 360, 3, undefined, 10)
    + (id === "sales" ? sales(pen) : holidays(pen))
    + show(typing, 4860, 150, 3, 5460) + show(answer, 5550, 365, 6);
  return el("view", { id, viewBox: `0 ${y} ${width} ${height}` })
    + group(0, y, el("g", {
      opacity: still ? 1 : 0, lang: "ja", "font-family": "-apple-system,BlinkMacSystemFont,Helvetica Neue,Arial,Hiragino Sans,Yu Gothic UI,Noto Sans CJK JP,sans-serif",
      "stroke-linecap": "round", "stroke-linejoin": "round", style: "font-variant-numeric:tabular-nums",
    }, content));
}
