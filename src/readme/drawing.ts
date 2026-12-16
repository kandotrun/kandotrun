import { el, esc } from "../render/svg";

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

export const group = (x: number, y: number, body: string) => el("g", { transform: `translate(${x} ${y})` }, body);
export const circle = (cx: number, cy: number, r: number, fill: string) => el("circle", { cx, cy, r, fill });
export const box = (x: number, y: number, width: number, height: number, rx: number, fill: string, stroke?: string) =>
  el("rect", { x, y, width, height, rx, fill, stroke });
export const path = (d: string, stroke: string, width = 1, fill = "none", body?: string) =>
  el("path", { d, stroke, "stroke-width": width, fill }, body);
export const text = (x: number, y: number, value: string | number, size: number, fill: string, weight = 500, anchor = "middle") =>
  el("text", { x, y, fill, "font-size": size, "font-weight": weight, "text-anchor": anchor }, esc(value));

// Unlike the moving version, a still contains only the final state. In particular,
// it must not paint the typing indicator or the working day under the PTO marker.
export function drawing(theme: string, startMs: number, still: boolean) {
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
export type Drawing = ReturnType<typeof drawing>;

// Each illustration is a named view on the same clock as the text and links.
export const demoWidth = 372;

export function frame(id: string, y: number, height: number, startMs: number, pen: Drawing, content: string) {
  const reveal = pen.still ? "" : el("animate", {
    attributeName: "opacity", from: 0, to: 1, begin: `${startMs}ms`, dur: "300ms", fill: "freeze",
  }) + pen.animate("transform", "0 4;0 0", 0, 300, "translate");
  return el("view", { id, viewBox: `0 ${y} ${demoWidth} ${height}` })
    + group(0, y, el("g", {
      opacity: pen.still ? 1 : 0, lang: "ja", "font-family": "-apple-system,BlinkMacSystemFont,Helvetica Neue,Arial,Hiragino Sans,Yu Gothic UI,Noto Sans CJK JP,sans-serif",
      "stroke-linecap": "round", "stroke-linejoin": "round", style: "font-variant-numeric:tabular-nums",
    }, reveal + content));
}
