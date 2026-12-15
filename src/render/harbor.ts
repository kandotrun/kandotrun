import { esc, svgDoc } from "./svg";
import { fontStack } from "./theme";
import type { RenderContext } from "./types";

const repeat = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join("");

/** Three staggered terraces, with a common baseline for each house's rise. */
function town(night: boolean) {
  const walls = night ? ["#315072", "#42638a", "#263c64"] : ["#ffad7d", "#fff4cc", "#68b4bd"];
  return repeat(3, row => repeat(13, i => {
    const x = i * 54 - row * 74;
    const y = 226 + row * 38 + Math.floor(i / 3) * 15;
    const h = 27 + ((i * 17 + row * 13) % 29);
    const wall = walls[(row + i * 2) % 3];
    const roof = (i + row) % 3 ? "#193859" : "#eb6046";
    return `<g transform="translate(${x} ${y})"><g class="rise" style="animation-delay:${-4 + i * 0.09 + row * 0.12}s">
      <path fill="${wall}" d="M0 ${356-y}V-${h}l17-16 17 16h24V${356-y}Z"/>
      <path fill="#102d50" opacity=".46" d="M34 ${356-y}V-${h}h24V${356-y}Z"/>
      <path fill="${roof}" d="M-4 -${h}l19-19h28l19 19H33l-16-14-15 14Z"/>
      <path fill="${night || i % 2 ? "#ffe492" : "#1b4363"}" d="M6 -21h6v10H6zM19 -21h6v10h-6zM41 -21h9v10h-9z"/>
      <path stroke="#193859" stroke-width="2" d="M39 -${h+14}v-13m-6 5h12m-10 4h8"/>
    </g></g>`;
  }));
}

export async function renderHarbor(name: string, { theme, assets }: RenderContext) {
  const night = theme.name === "dark";
  const ink = night ? "#fff4d8" : "#102e51";
  const code = "const town = await build(sea)";
  const fonts = await assets.fontCss("display-bold", name) + await assets.fontCss("mono", code);
  const gradient = (id: string, start: string, end: string) =>
    `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient>`;
  return svgDoc({
    width: 1200, height: 440, title: name,
    desc: "海辺の街が立ち上がり、屋根を走る光が灯台に届く。",
    defs: gradient("sky", night ? "#0d193c" : "#75d3ed", night ? "#db7678" : "#ffe2af") +
      gradient("sea", night ? "#286185" : "#45bcca", night ? "#091c3b" : "#12608d") +
      '<linearGradient id="beam"><stop stop-color="#fff1a8" stop-opacity="0"/><stop offset="1" stop-color="#fffbd4"/></linearGradient>',
    style: `${fonts}
      .rise{animation:rise 10s ease-in-out infinite}
      @keyframes rise{0%,70%,100%{transform:scaleY(1)}78%{transform:scaleY(.03)}89%{transform:scaleY(1.06)}}
      .signal{animation:signal 10s linear -4s infinite}
      @keyframes signal{0%,12%{transform:translateX(-60px)}30%,100%{transform:translateX(1050px)}}
      .lamp{animation:lamp 10s ease -4s infinite}
      @keyframes lamp{0%,23%,62%,100%{opacity:.12}31%,47%{opacity:.95}}
      .ripple{animation:ripple 4s ease-in-out infinite alternate}
      @keyframes ripple{to{transform:translateX(17px);opacity:.45}}
      .boat{animation:float 7s ease-in-out infinite alternate}
      @keyframes float{to{transform:translate(48px,4px)}}
      @media(prefers-reduced-motion:reduce){*{animation:none!important}}`,
    body: `<path fill="url(#sky)" d="M0 0h1200v440H0z"/>
    ${repeat(52,i=>`<circle cx="${i*313%1200}" cy="${i*71%185}" r="${1+i%2}" fill="#fff" opacity=".55"/>`)}
    <circle cx="828" cy="144" r="83" fill="#fff2b2"/>
    <path fill="#fff" opacity=".48" d="M590 113h129l21 8H555zM867 153h169l24 7H841zM1070 54h130v9h-169z"/>
    <path fill="#526798" opacity=".6" d="M0 198l195-26 147 35 162-54 64 24 87-16 130 59 117-34 87 20 144-77 67 19v174H0Z"/>
    <path fill="#254978" d="M0 154l202 87 163-29 114 22 105-24 199 77 160-40 115-45 142-29v156H0Z"/>
    <path fill="url(#sea)" d="M0 285h1200v155H0z"/>
    <g fill="#a2f4f1" opacity=".46">${repeat(105,i=>`<path d="M${i*173%1200} ${288+i*31%152}h${6+i%37}v2h-${6+i%37}Z"/>`)}</g>
    <g class="ripple" fill="#ffdf95">${repeat(26,i=>`<rect x="${769+i*37%63}" y="${286+i*6}" width="${18+i*31%72}" height="3"/>`)}</g>
    <g fill="none" stroke="#152f51" stroke-width="3"><path d="M580 79q10-2 18 7 7-12 18-11M628 57q7 0 12 5 6-9 13-8M656 97q7 0 12 5 6-9 13-8"/></g>
    <text x="50" y="89" fill="${ink}" style="font:700 62px ${fontStack.display.replaceAll('"', "'")};letter-spacing:-2px">${esc(name)}</text>
    <text x="53" y="134" fill="${ink}" style="font:500 22px ${fontStack.mono.replaceAll('"', "'")}">${code}</text>
    <path fill="#163854" d="M0 214l663 77v65H0Z"/>
    ${town(night)}
    <path fill="none" stroke="#152f51" stroke-width="4" d="M52 302V203m-13 12h26M236 324V226m-13 12h26M421 347V260m-13 12h26"/>
    <path fill="none" stroke="#152f51" stroke-width="1.8" d="M0 212Q18 220 52 215Q132 270 236 238Q318 299 421 272M0 219Q18 227 52 222Q132 283 236 245Q318 312 421 279"/>
    <path fill="#122d4a" d="M0 302h180v15h160v15h180v17h142v19H0Z"/>
    <path fill="#183351" d="M0 356h1023v8H0zM680 364h12v29h-12zM770 364h12v29h-12zM860 364h12v29h-12z"/>
    <path stroke="#5dd7de" stroke-width="2" d="M0 356h1010"/>
    <g class="signal"><path stroke="#ffbd51" stroke-width="5" d="M-52 356H0"/><circle cy="356" r="7" fill="#fff9be"/></g>
    <g class="boat"><path fill="#fff6ce" d="M699 324l29-39v39zM732 298l14 26h-14z"/><path fill="#ee6953" d="M693 327h61l-11 9h-40z"/></g>
    <path fill="#102846" d="M875 395l44-34 51-14 37-30 62-8 44-37 87 8v160H839Z"/>
    <path fill="#315875" d="M916 365l53-19 42-29 118-14-75 24-25 26-32-4zM1052 380l72-60 76-15v15z"/>
    <g transform="translate(1022 322)"><g class="rise" style="animation-delay:-2.4s">
      <path fill="#ffeec6" d="M-42 0l17-187h50L42 0Z"/>
      <path fill="#f15944" d="M-30-136h60l5 55h-70Z"/>
      <path fill="#183451" opacity=".38" d="M7 0l-3-187h21L42 0Z"/>
      <path fill="#132d4d" d="M-12 0v-34h19V0ZM-8-67v14h8v-14ZM-7-168v16h7v-16ZM-39-183v-9h78v9ZM-25-192v-37h50v37Z"/>
      <path fill="#ff684c" d="M-35-228l35-22 35 22Z"/>
      <path stroke="#162d4b" stroke-width="3" fill="none" d="M0-249v-18M-38-188v-14h76v14M-30-188v-14M30-188v-14"/>
      <path fill="#fff4a2" d="M-19-222h38v23h-38Z"/>
      <g class="lamp"><path fill="url(#beam)" d="M0-210l-535-99v193Z"/><circle cy="-210" r="31" fill="#ffec91" opacity=".55"/></g>
    </g></g>`,
  });
}
