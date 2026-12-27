// Every picture in the lessons is drawn here, as plain SVG text, so that the
// same drawing can go on a page, in a film or into a downloaded file.
// Props sit on a 48 by 48 grid. Lesson files name them: "girl ball", "mango*3",
// "'ಅ' elephant", "grid:3x4".
const K = '#1b2a5b', Y = '#f7bd2c', R = '#d8404a', G = '#4aa564', D = '#2b7a49', B = '#8fc9ee', M = '#b57a45', W = '#fff', O = '#f08a3c', P = '#f3b6a8', S = '#c98f68', V = '#8d78d8', N = '#5b4433', L = '#dfe6f2';
const st = `stroke="${K}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${st} ${x}/>`;
const c = (x, y, r, f = 'none', a = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st} ${a}/>`;
const e = (x, y, rx, ry, f, a = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${st} ${a}/>`;
const r = (x, y, w, h, f, rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${st}/>`;
const eye = (x, y, z = 1.7) => `<circle cx="${x}" cy="${y}" r="${z}" fill="${K}"/>`;
const light = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-opacity=".8"/>`;

const face = (y, skin = S) => c(24, y, 8.5, skin) + eye(21, y + 1, 1.3) + eye(27, y + 1, 1.3) + `<path d="M21.500 ${y + 4}q2.500 2 5 0" fill="none" ${st} stroke-width="1.500"/>`;
const PROPS = {
  ant: e(11, 27, 6, 5, N) + e(23, 28, 5, 4, N) + e(36, 26, 8, 6.5, N) + p('M8 23L4 16M12 22l1-7M20 31l-3 8M24 32v8M28 30l5 9') + `<circle cx="9" cy="26" r="1.300" fill="#fff"/>`,
  ball: c(24, 24, 17, R) + p('M9 16c10 3 21 3 30 0M9 32c10-3 21-3 30 0') + light('M16 12c2-1 4-2 6-2'),
  battery: r(8, 15, 28, 19, G) + r(36, 20, 5, 9, L) + p('M22 15v19') + `<path d="M12 24.500h6M15 21.500v6M27 24.500h5" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>`,
  bell: p('M24 8c-10 0-10 12-12 24h24C34 20 34 8 24 8z', Y) + p('M8 32h32v4H8z', Y) + c(24, 40, 3.5, R) + p('M24 8V4') + light('M19 15c-1 3-1 6-2 9'),
  bird: p('M8 20c2-10 16-12 20-2l15 12c-8 9-27 11-31-2z', G) + p('M20 24c6-2 11 1 13 7-6 2-12 0-13-7z', D) + p('M9 17l-6 3 6 4z', O) + eye(16, 18, 2) + p('M22 38v5M28 37v5'),
  boat: p('M5 31h38l-6 10H11z', M) + p('M23 6v22H9z', W) + p('M27 11l12 17H27z', R) + p('M25 5v26') + `<path d="M3 44c4-3 7-3 10.500 0s7 3 10.500 0 7-3 10.500 0 7 3 10.500 0" fill="none" stroke="#4e9fd1" stroke-width="2.500" stroke-linecap="round"/>`,
  book: p('M24 13C18 8 11 8 5 9v29c6-1 13-1 19 4 6-5 13-5 19-4V9c-6-1-13-1-19 4z', W) + p('M24 13v29') + `<path d="M10 17c4 0 7 .5 10 2M10 23c4 0 7 .5 10 2M10 29c4 0 7 .5 10 2M38 17c-4 0-7 .5-10 2M38 23c-4 0-7 .5-10 2" fill="none" stroke="${V}" stroke-width="2" stroke-linecap="round"/>`,
  boy: p('M15 45c0-14 3-20 9-20s9 6 9 20z', '#4f83d8') + p('M18 30l-7 8M30 30l7 8') + face(16) + p('M15.500 14c0-12 17-12 17 0-4-4-13-4-17 0z', K),
  bridge: p('M3 22h42v7H3z', M) + p('M7 29c1 12 15 12 17 0M24 29c2 12 16 12 17 0M7 22v-8M17 22v-8M31 22v-8M41 22v-8M4 14h40') + `<path d="M3 44c4-3 7-3 10.500 0s7 3 10.500 0 7-3 10.500 0 7 3 10.500 0" fill="none" stroke="#4e9fd1" stroke-width="2.500" stroke-linecap="round"/>`,
  bulb: p('M24 5c-9 0-14 6-14 13 0 8 7 10 7 17h14c0-7 7-9 7-17 0-7-5-13-14-13z', Y) + r(17, 35, 14, 8, L) + p('M17 39h14M20 22l4 4 4-4M24 26v9') + light('M16 14c1-2 3-4 5-4'),
  bus: r(3, 12, 42, 25, R, 5) + r(8, 17, 8, 8, W) + r(19, 17, 8, 8, W) + r(30, 17, 10, 8, W) + p('M3 30h42') + c(13, 38, 5, L) + c(35, 38, 5, L),
  cat: p('M12 22L10 8l9 6h10l9-6-2 14c2 14-5 19-12 19S10 36 12 22z', O) + eye(19, 24, 2) + eye(29, 24, 2) + p('M22 29h4l-2 2.500zM24 31.500v2M13 28l-9-2M13 31l-9 2M35 28l9-2M35 31l9 2', P),
  clock: c(24, 24, 18, W) + c(24, 24, 1.5, K) + p('M24 24V13M24 24l8 5') + `<path d="M24 9v2M24 37v2M9 24h2M37 24h2" stroke="${R}" stroke-width="2.500" stroke-linecap="round"/>`,
  cloud: p('M13 36c-12 0-11-14-1-14 0-13 18-14 21-3 13-1 13 17 2 17z', W),
  coin: c(24, 24, 17, Y) + c(24, 24, 12.5, '#fbd566') + p('M19 17h11M19 22h11M20 17c11 0 9 10 0 10l8 6'),
  compass: c(24, 24, 18, W) + p('M24 12l5 12h-10z', R) + p('M24 36l-5-12h10z', L) + eye(24, 24, 1.8) + p('M24 6v2M24 40v2M6 24h2M40 24h2'),
  cow: p('M13 14h22v14c0 15-22 15-22 0z', W) + p('M13 16c-6-1-9 2-9 6 4 1 7 0 9-2M35 16c6-1 9 2 9 6-4 1-7 0-9-2M16 31h16c0 11-16 11-16 0z', P) + p('M27 14h8v9c-5 0-8-4-8-9z', N) + p('M14 14c-4-3-4-6-3-9M34 14c4-3 4-6 3-9') + eye(19, 22, 2) + eye(30, 23, 2) + eye(21, 35, 1.2) + eye(27, 35, 1.2),
  cup: p('M9 14h26l-3 26H12z', B) + p('M34 19c10-2 9 14-1 13') + p('M10 22h24') + light('M15 27l1 8'),
  dice: r(8, 8, 32, 32, W, 6) + [[16, 16], [32, 16], [24, 24], [16, 32], [32, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${R}"/>`).join(''),
  drop: p('M24 5c9 13 14 19 14 25 0 18-28 18-28 0 0-6 5-12 14-25z', '#5fb4e6') + light('M17 30c0 4 2 7 6 7'),
  drum: p('M8 16v16c0 9 32 9 32 0V16z', R) + e(24, 16, 16, 6, W) + p('M8 18l8 19 8-15 8 15 8-19') + p('M36 12l8-8M31 11l4-8'),
  ear: p('M14 22c-2-22 26-20 22 0-1 6-6 8-7 13-1 8-12 8-12 0', S) + p('M19 21c0-11 13-10 12 0-1 5-6 4-6 9'),
  elephant: p('M12 20c0-15 26-15 28 2v18h-7v-9h-8v9h-7V29', L) + p('M13 13C2 12 3 29 13 28c4-3 5-12 0-15z', '#c3cee2') + p('M12 28c-1 6-3 9-7 8v4c8 1 12-4 13-11') + eye(19, 19, 1.7) + p('M40 22c3 2 4 5 4 9'),
  eye: p('M4 24c9-15 31-15 40 0-9 15-31 15-40 0z', W) + c(24, 24, 8, M) + c(24, 24, 3.5, K) + `<circle cx="27" cy="21" r="1.600" fill="#fff"/>` + p('M11 13L8 9M20 9l-1-5M29 9l1-5M37 13l3-4'),
  fish: p('M6 24c7-11 21-12 29-1l8-8v18l-8-8C27 36 13 35 6 24z', O) + p('M19 16c3 5 3 11 0 17M25 20c2 2 2 6 0 9') + eye(13, 22, 2),
  flower: [0, 72, 144, 216, 288].map((a) => e(24, 9, 6, 7, '#f291a9', `transform="rotate(${a} 24 18)"`)).join('') + c(24, 18, 5, Y) + p('M24 32v13') + p('M24 41c-8 1-11-3-12-8 7-1 11 3 12 8zM24 43c6 0 9-3 10-7-6-1-9 2-10 7z', G),
  girl: p('M12 45c1-14 5-20 12-20s11 6 12 20z', R) + p('M17 31l-6 8M31 31l6 8') + p('M15 17c-5 3-6 8-5 12M33 17c5 3 6 8 5 12', 'none', 'stroke-width="4"') + face(16) + p('M15 16c0-14 18-14 18 0-3-1-6-3-9-6-3 3-6 5-9 6z', K) + c(9.5, 29, 2, Y) + c(38.5, 29, 2, Y),
  grain: p('M24 45V14') + [[14, 0], [20, 1], [26, 0], [32, 1]].map(([y]) => p(`M24 ${y + 4}c-9 0-10-6-9-9 6 0 9 4 9 9zM24 ${y + 4}c9 0 10-6 9-9-6 0-9 4-9 9z`, Y)).join('') + p('M24 12c-4-3-3-7 0-9 3 2 4 6 0 9z', Y),
  granny: p('M10 45c1-14 6-19 14-19s13 5 14 19z', V) + p('M14 34c8 3 14 0 19-7l4 8', Y) + face(16) + p('M15 15c0-13 18-13 18 0-3-5-15-5-18 0z', L) + c(24, 4.5, 3.5, L) + c(20.5, 16.8, 3.2) + c(27.5, 16.8, 3.2),
  hand: p('M15 45V31L8 23c-2-3 2-6 4-3l5 5V9c0-4 5-4 5 0v11V6c0-4 5-4 5 0v14V8c0-4 5-4 5 0v14-9c0-4 5-4 5 0v19c0 6-3 8-4 13z', S),
  house: p('M4 23L24 6l20 17z', R) + r(9, 23, 30, 20, '#fbe3b0') + r(20, 30, 8, 13, M) + r(12, 28, 5, 6, B) + r(31, 28, 5, 6, B),
  kite: p('M24 3l13 14-13 17L11 17z', R) + p('M24 3l13 14H24z', Y) + p('M24 17h13L24 34z', G) + p('M24 3v31M11 17h26M24 34c-6 4 6 6 0 11'),
  lamp: p('M5 28h38c-2 9-9 13-19 13S7 37 5 28z', M) + p('M24 27c-8-7-2-12 0-21 3 8 8 14 0 21z', Y) + p('M24 26c-3-3-1-6 0-9 1 3 3 6 0 9z', O) + light('M12 32c2 3 5 5 8 5'),
  leaf: p('M9 39C5 19 19 7 41 7c1 21-11 36-32 32z', G) + light('M12 36L32 16M20 28v-9M20 28h9M26 22v-7') + p('M9 39l-5 5'),
  letter: r(5, 11, 38, 26, W, 3) + p('M5 13l19 15 19-15') + `<circle cx="37" cy="31" r="3.500" fill="${R}"/>`,
  magnifier: c(20, 20, 14, B) + p('M30 30l13 13', 'none', 'stroke-width="5"') + light('M12 18c1-4 3-6 7-7'),
  mango: p('M30 12c10 4 13 16 6 24S14 42 11 32 20 8 30 12z', Y) + p('M29 12c0-6 5-8 11-7-1 6-6 9-11 7z', G) + light('M17 30c0-5 3-10 7-13'),
  map: p('M5 11l12-4 14 5 12-4v29l-12 4-14-5-12 4z', '#fbe3b0') + p('M17 7v29M31 12v29') + `<path d="M9 28c5-8 9 3 14-5s8-2 11-9" fill="none" stroke="${R}" stroke-width="2.500" stroke-dasharray="3 4" stroke-linecap="round"/>` + `<path d="M34 24l5 5M39 24l-5 5" stroke="${D}" stroke-width="2.500" stroke-linecap="round"/>`,
  mountain: p('M2 41L19 9l10 17 5-7 12 22z', '#8a9cc4') + p('M19 9l6 10-4 3-3-3-4 4-1-3z', W) + p('M2 41h44'),
  pencil: p('M8 40l3-11L34 6l8 8-23 23z', Y) + p('M34 6l8 8-4 4-8-8z', R) + p('M11 29l8 8-11 3z', '#fbe3b0') + p('M8 40l1.500-5 3.500 3.500z', K),
  people: p('M2 43c0-12 4-16 9-16s9 4 9 16z', G) + c(11, 19, 6, S) + p('M28 43c0-12 4-16 9-16s9 4 9 16z', O) + c(37, 19, 6, S) + p('M14 45c0-14 4-19 10-19s10 5 10 19z', V) + c(24, 16, 7, S) + p('M17 14c1-9 13-9 14 0-4-3-10-3-14 0zM5 17c1-7 11-7 12 0-4-2-8-2-12 0zM31 17c1-7 11-7 12 0-4-2-8-2-12 0z', K),
  plate: e(24, 28, 21, 11, W) + e(24, 27, 14, 6.5, L) + p('M14 25c4-10 16-11 20 0-5 4-15 4-20 0z', W) + `<path d="M18 23l1-2M23 21l1-2M28 22l1-2M21 25l1-1M27 25l1-1" stroke="${Y}" stroke-width="2" stroke-linecap="round"/>`,
  pot: p('M17 12c0 4-10 8-10 18 0 14 34 14 34 0 0-10-10-14-10-18z', M) + p('M14 7h20v5H14z', M) + light('M10 27c9 4 19 4 28 0'),
  scale: p('M24 6v34M14 42h20M8 14h32M8 14L3 28h10zM40 14l-5 14h10z') + p('M2 28h12c0 7-12 7-12 0zM34 28h12c0 7-12 7-12 0z', Y) + c(24, 8, 3, R),
  school: p('M4 42V20h40v22z', '#fbe3b0') + p('M2 20l6-8h32l6 8z', R) + r(20, 29, 8, 13, M) + r(8, 25, 7, 6, B) + r(33, 25, 7, 6, B) + p('M24 12V3') + p('M24 3h9l-2 3 2 3h-9z', O),
  seed: p('M24 7c13 9 15 23 5 33-14 4-23-7-17-20 2-6 7-10 12-13z', M) + light('M20 17c-4 5-5 10-3 14') + p('M24 7c1-2 3-3 5-3'),
  sprout: p('M24 42V22') + p('M24 24C22 13 13 10 5 11c1 9 9 15 19 13zM24 21c1-9 9-13 18-12 0 9-8 14-18 12z', G) + p('M8 42c5-6 27-6 32 0z', M),
  star: p('M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z', Y),
  stick: p('M8 40L38 6l3 3-30 34z', M) + p('M27 19l9 1'),
  stone: p('M6 36c-2-12 7-22 18-22s21 9 18 21c-3 7-33 8-36 1z', '#a9b4c9') + light('M14 25c2-3 5-5 8-5') + p('M28 26l5 4'),
  sun: c(24, 24, 10, Y) + `<path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  tap: p('M4 17h22c9 0 14 4 14 13h-9c0-4-2-5-6-5H4z', L) + p('M17 17V9M10 9h14', 'none', 'stroke-width="3"') + p('M35.500 34c4 5 4 9 0 9s-4-4 0-9z', '#5fb4e6'),
  tree: p('M21 44c1-7 1-12 0-18h6c-1 6-1 11 1 18z', M) + p('M24 4C14 3 11 10 12 14 3 16 4 30 15 29c5 4 13 4 18 0 11 1 12-13 3-15 1-6-3-11-12-10z', G) + light('M14 18c1-1 3-2 5-1M27 11c2 0 3 1 4 2'),
  well: p('M7 27v13c0 7 34 7 34 0V27z', '#a9b4c9') + e(24, 27, 17, 6, '#4e9fd1') + p('M10 27V9M38 27V9M7 9h34M24 9v13') + p('M20 22h8l-1 6h-6z', M),
  wheel: c(24, 24, 19, M) + c(24, 24, 13, '#fbe3b0') + p('M24 11v26M11 24h26M15 15l18 18M33 15L15 33') + c(24, 24, 4, R),
  moon: p('M30 6C15 8 11 27 22 37c6 5 15 4 19-1C26 37 20 18 30 6z', Y),
};
export const PROP_NAMES = Object.keys(PROPS);
export const prop = (name) => PROPS[name] ?? PROPS.star;
const esc = (x) => x.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

function group(token) {
  let m;
  if ((m = /^'(.+)'$/.exec(token))) {
    const n = [...new Intl.Segmenter().segment(m[1])].length;
    const w = Math.max(84, n * 34 + 20);
    return { w, svg: () => `<rect x="3" y="16" width="${w - 6}" height="70" rx="12" fill="#fff" ${st}/><text x="${w / 2}" y="66" text-anchor="middle" font-family="Tamma,Baloo Tamma 2,Nirmala UI,Noto Sans Kannada,Noto Sans Devanagari,sans-serif" font-weight="700" font-size="${n > 4 ? 34 : 42}" fill="${K}">${esc(m[1])}</text>` };
  }
  if ((m = /^grid:(\d+)x(\d+)$/.exec(token))) {
    const [R0, C0] = [Number(m[1]), Number(m[2])], s = Math.min(96 / R0, 200 / C0);
    return { w: C0 * s + 4, svg: () => Array.from({ length: R0 * C0 }, (_, i) => `<rect x="${2 + (i % C0) * s}" y="${98 - R0 * s + Math.floor(i / C0) * s}" width="${s}" height="${s}" fill="${(i + Math.floor(i / C0) * (C0 % 2 ? 0 : 1)) % 2 ? '#ffe9a8' : Y}" ${st}/>`).join('') };
  }
  const [name, times] = token.split('*');
  const n = Number(times ?? 1);
  const cols = n === 1 ? 1 : n <= 3 ? n : Math.ceil(Math.sqrt(n * 1.7));
  const rows = Math.ceil(n / cols), s = n === 1 ? 96 : Math.min(96 / rows, 62);
  return {
    w: cols * s, svg: (i) => Array.from({ length: n }, (_, j) => `<g class="pop" style="--i:${i + j * 0.5}"><g transform="translate(${(j % cols) * s} ${98 - rows * s + Math.floor(j / cols) * s}) scale(${s / 48})">${prop(name)}</g></g>`).join(''),
  };
}
/** The drawing for a line such as "girl ball cloud". `max` is where a row ends. */
export function artSvg(line, { max = 460, title = '' } = {}) {
  const rows = [[]];
  for (const g of line.match(/'[^']+'|\S+/g).map(group)) {
    const row = rows.at(-1);
    if (row.length && row.reduce((n, x) => n + x.w + 14, 0) + g.w > max) rows.push([g]); else row.push(g);
  }
  const width = (row) => row.reduce((n, x) => n + x.w, 0) + 14 * (row.length - 1);
  const W0 = Math.max(...rows.map(width)), H = rows.length * 108;
  let k = 0;
  const body = rows.map((row, y) => {
    let x = (W0 - width(row)) / 2;
    return row.map((g) => { const s = `<g transform="translate(${x} ${y * 108 + 4})">${g.svg(k++)}</g>`; x += g.w + 14; return s; }).join('');
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 ${W0 + 4} ${H}" ${title ? `role="img" aria-label="${esc(title)}"` : 'aria-hidden="true"'}>${body}</svg>`;
}

/** Class 1 is a seed that has just opened; Class 10 is a tree with mangoes. */
export function plantSvg(n) {
  const top = 92 - 12 - n * 6.4, stem = 1.6 + n * 0.55;
  const out = [`<path d="M12 104c8-15 68-15 76 0z" fill="${M}" ${st}/>`];
  if (n < 8) {
    out.push(`<path d="M50 92C${48 + n} ${92 - n * 3} ${52 - n} ${top + n * 2} 50 ${top}" fill="none" stroke="${D}" stroke-width="${stem + 1.5}" stroke-linecap="round"/>`);
    for (let i = 0; i < n; i++) {
      const y = 86 - i * (n > 1 ? (80 - top) / (n - 1) : 0) * 0.92, side = i % 2 ? 1 : -1, z = 11 + n * 0.9 - i * 0.5;
      out.push(`<path d="M50 ${y}c${side * z * 0.3} ${-z} ${side * z * 1.4} ${-z * 1.1} ${side * z * 1.9} ${-z * 0.7}c${-side * z * 0.2} ${z * 0.8} ${-side * z} ${z * 1.1} ${-side * z * 1.9} ${z * 0.7}z" fill="${i % 3 ? G : '#6dbf7f'}" ${st}/>`);
    }
    if (n >= 6) out.push(`<circle cx="50" cy="${top - 1}" r="6" fill="${Y}" ${st}/>`);
  } else {
    out.push(`<path d="M45 98c2-14 1-22-1-34h12c-2 12-3 20 1 34z" fill="${M}" ${st}/>`);
    const s = 0.86 + (n - 8) * 0.13;
    out.push(`<g transform="translate(50 44) scale(${s}) translate(-50 -44)"><path d="M50 8C36 6 29 15 31 23 16 24 13 46 29 50c5 14 36 16 43 1 16-3 15-26 0-28 3-10-8-17-22-15z" fill="${G}" ${st}/>${light('M32 32c2-3 5-4 8-3M56 18c4 0 6 2 7 4')}${Array.from({ length: (n - 7) * 2 }, (_, i) => `<circle cx="${[36, 60, 48, 68, 28, 55][i]}" cy="${[44, 34, 26, 45, 38, 50][i]}" r="4.500" fill="${i % 2 ? O : Y}" ${st}/>`).join('')}</g>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 106" aria-hidden="true">${out.join('')}</svg>`;
}
