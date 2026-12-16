import { el, esc } from "../render/svg";

function palette(dark: boolean) {
  return dark ? {
    bg: "#0d1117", panel: "#1c1c1e", hair: "#38383a", ink: "#f5f5f7", sub: "#98989d",
    line: "#545458", muted: "#2c2c2e", solid: "#0a84ff", inverse: "#ffffff", tile: "#2c2c2e",
    blue: "#0a84ff", teal: "#64d2ff", bar: "#5e9eff", tint: "#1a2f4d", bubble: "#2c2c2e", dot: "#48484a",
  } : {
    bg: "#ffffff", panel: "#f5f5f7", hair: "#e5e5ea", ink: "#1c1c1e", sub: "#636366",
    line: "#aeaeb2", muted: "#e5e5ea", solid: "#007aff", inverse: "#ffffff", tile: "#ffffff",
    blue: "#007aff", teal: "#007e95", bar: "#5a9cf8", tint: "#e5f1ff", bubble: "#e9e9eb", dot: "#c7c7cc",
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
// The 372px card is offset by 7px so its 1px-inset border aligns with the bubble rect at x = 8.
export const demoWidth = 380;

export function frame(id: string, y: number, height: number, startMs: number, pen: Drawing, content: string) {
  const reveal = pen.still ? "" : el("animate", {
    attributeName: "opacity", from: 0, to: 1, begin: `${startMs}ms`, dur: "300ms", fill: "freeze",
  }) + pen.animate("transform", "0 4;0 0", 0, 300, "translate");
  return el("view", { id, viewBox: `0 ${y} ${demoWidth} ${height}` })
    + group(7, y, el("g", {
      opacity: pen.still ? 1 : 0, lang: "ja", "font-family": "-apple-system,BlinkMacSystemFont,Helvetica Neue,Arial,Hiragino Sans,Yu Gothic UI,Noto Sans CJK JP,sans-serif",
      "stroke-linecap": "round", "stroke-linejoin": "round", style: "font-variant-numeric:tabular-nums",
    }, reveal + content));
}
