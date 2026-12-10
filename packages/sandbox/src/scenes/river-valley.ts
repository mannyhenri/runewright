// The River Valley scene from the gameplay design, drawn as flat vector shapes.
// Used as the gameplay backdrop and, dimmed, behind the rune canvas and spell book.
// Layers run back to front: sky, mountains, far hills, river, burning forest, wind vortex,
// left bank terraces, birches, spell circle and caster, foreground trees and boulders.
import { STAGE_W, STAGE_H, rng, kingfisher, flyingBird, flowers, sparkles } from '@runewright/render';

type Pt = [number, number];

const P = 'gameplay-rv';

const GRASS = '#7d7c28';
const GRASS_LIT = '#bfae28';
const GRASS_BRIGHT = '#cdb52c';
const GRASS_MID = '#9a9229';
const GRASS_DARK = '#5f6a26';
const WATER = '#3aa6a4';
const WATER_LIGHT = '#6cc4bb';
const WATER_PALE = '#a5dcc8';
const WATER_DEEP = '#2a8f96';
const FOAM = '#eefaf6';
const ROCK_TOP = '#cf977f';
const ROCK_SIDE = '#a57a80';
const ROCK_DARK = '#7b6076';
const PINE_DARK = '#27482c';
const PINE_MID = '#365e33';
const PINE_LIT = '#6f8a2c';
const GOLD_GLOW = '#ffd85e';
const GOLD_HOT = '#fff3b8';
const TEAL_GLOW = '#7df0e0';

const n1 = (v: number) => v.toFixed(1);

function poly(pts: Pt[], fill: string, extra = ''): string {
  return `<polygon points="${pts.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ')}" fill="${fill}" ${extra}/>`;
}

// A closed shape with rounded corners: a quadratic curve through the midpoints of the outline.
function blob(pts: Pt[], fill: string, extra = ''): string {
  const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = m(pts[pts.length - 1], pts[0]);
  let d = `M${n1(s[0])},${n1(s[1])}`;
  pts.forEach((p, i) => {
    const e = m(p, pts[(i + 1) % pts.length]);
    d += ` Q${n1(p[0])},${n1(p[1])} ${n1(e[0])},${n1(e[1])}`;
  });
  return `<path d="${d} Z" fill="${fill}" ${extra}/>`;
}

// An open smooth line through points.
function curve(pts: Pt[]): string {
  let d = `M${n1(pts[0][0])},${n1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const e: Pt = i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    d += ` Q${n1(pts[i][0])},${n1(pts[i][1])} ${n1(e[0])},${n1(e[1])}`;
  }
  return d;
}

function line(pts: Pt[], stroke: string, width: number, extra = ''): string {
  return `<path d="${curve(pts)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
}

function defs(): string {
  const lin = (id: string, stops: Array<[number, string, number?]>, vertical = true) =>
    `<linearGradient id="${P}-${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">` +
    stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('') +
    '</linearGradient>';
  const rad = (id: string, stops: Array<[number, string, number]>) =>
    `<radialGradient id="${P}-${id}">` +
    stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('') +
    '</radialGradient>';
  return (
    '<defs>' +
    lin('sky', [[0, '#f59a94'], [0.3, '#fba37a'], [0.62, '#fdb262'], [1, '#fdd77a']]) +
    lin('smoke', [[0, '#6b4656'], [0.55, '#7a3f4a'], [1, '#b03a36']]) +
    lin('pillar-gold', [[0, GOLD_GLOW, 0], [0.75, GOLD_GLOW, 0.75], [1, GOLD_HOT, 0.95]]) +
    lin('pillar-teal', [[0, TEAL_GLOW, 0], [0.75, TEAL_GLOW, 0.7], [1, '#e8fff8', 0.9]]) +
    lin('pillar-down', [[0, '#c8ffd8', 0.85], [1, TEAL_GLOW, 0]]) +
    lin('fall', [[0, '#f4fdfb'], [0.6, '#a9e3ea'], [1, '#7fd2de']]) +
    lin('face', [[0, '#8f7f34'], [0.45, '#b0854a'], [1, '#cf9070']], false) +
    rad('sun', [[0, '#fff6b0', 0.95], [0.45, '#ffe680', 0.55], [1, '#ffd870', 0]]) +
    rad('circle', [[0, '#d6fff2', 0.9], [0.5, '#7fe8d2', 0.75], [0.8, '#5fd8c4', 0.4], [1, '#5fd8c4', 0]]) +
    rad('haze', [[0, '#ffe98a', 0], [0.6, '#ffd85e', 0.1], [0.8, '#ffc93e', 0.26], [1, '#ffd85e', 0]]) +
    rad('fireglow', [[0, '#ffb04a', 0.7], [1, '#ff7a3a', 0]]) +
    rad('staff', [[0, '#ffffff', 1], [0.35, '#bffff2', 0.8], [1, '#7df0e0', 0]]) +
    '</defs>'
  );
}

// ---------- trees ----------

interface PineLook { dark?: string; lit?: string; trunk?: string; spread?: number; light?: -1 | 0 | 1 }

// A layered pine with drooping boughs. Trunk base at (x, y), h tall.
function pine(x: number, y: number, h: number, o: PineLook = {}): string {
  const dark = o.dark ?? PINE_DARK;
  const lit = o.lit ?? PINE_MID;
  const half = h * (o.spread ?? 0.22);
  const side = o.light ?? -1;
  const tiers = h > 140 ? 6 : h > 60 ? 5 : 4;
  const crown = h * 0.88;
  let body = '';
  let light = '';
  for (let i = 0; i < tiers; i++) {
    const top = y - h + (crown * i * 0.82) / tiers;
    const bottom = y - h + (crown * (i + 1.15)) / tiers;
    const w = half * (0.3 + (0.7 * (i + 1)) / tiers);
    const dip = (bottom - top) * 0.22;
    body +=
      `M${n1(x)},${n1(top)} Q${n1(x + w * 0.35)},${n1(bottom - dip * 2.2)} ${n1(x + w)},${n1(bottom)} ` +
      `L${n1(x + w * 0.55)},${n1(bottom - dip)} L${n1(x + w * 0.3)},${n1(bottom + dip * 0.4)} L${n1(x)},${n1(bottom - dip * 0.8)} ` +
      `L${n1(x - w * 0.3)},${n1(bottom + dip * 0.4)} L${n1(x - w * 0.55)},${n1(bottom - dip)} L${n1(x - w)},${n1(bottom)} ` +
      `Q${n1(x - w * 0.35)},${n1(bottom - dip * 2.2)} ${n1(x)},${n1(top)} Z `;
    if (side !== 0) {
      light +=
        `M${n1(x)},${n1(top)} Q${n1(x + side * w * 0.35)},${n1(bottom - dip * 2.2)} ${n1(x + side * w)},${n1(bottom)} ` +
        `L${n1(x + side * w * 0.55)},${n1(bottom - dip)} L${n1(x + side * w * 0.3)},${n1(bottom + dip * 0.4)} ` +
        `Q${n1(x + side * w * 0.25)},${n1(bottom - dip * 2.4)} ${n1(x)},${n1(top)} Z `;
    }
  }
  const tw = Math.max(2, h * 0.035);
  return (
    `<rect x="${n1(x - tw)}" y="${n1(y - h * 0.16)}" width="${n1(tw * 2)}" height="${n1(h * 0.16)}" fill="${o.trunk ?? '#4f3530'}"/>` +
    `<path d="${body}" fill="${dark}"/>` +
    (light ? `<path d="${light}" fill="${lit}"/>` : '')
  );
}

function pineList(list: Array<[number, number, number]>, o: PineLook = {}): string {
  return list.map(([x, y, h]) => pine(x, y, h, o)).join('');
}

// One serrated leaf cluster: a ring of points alternating between two radii.
function leafBurst(x: number, y: number, k: number, turn: number, fill: string): string {
  const pts: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const a = turn + (i * Math.PI) / 7;
    const d = i % 2 ? k * 0.7 : k;
    pts.push([x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.9]);
  }
  return poly(pts, fill, 'stroke-linejoin="round"');
}

// A mass of birch leaves around (cx, cy): shaded, mid and sunlit clusters.
function leafClump(cx: number, cy: number, r: number, seed: number): string {
  const rnd = rng(seed);
  let shade = '';
  let mid = '';
  let hi = '';
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2;
    const d = r * (0.25 + rnd() * 0.65);
    const x = cx + Math.cos(a) * d * 1.25;
    const y = cy + Math.sin(a) * d * 0.8;
    const k = r * (0.4 + rnd() * 0.24);
    const turn = rnd() * 3;
    shade += leafBurst(x + k * 0.15, y + k * 0.3, k, turn, '#e39a1a');
    mid += leafBurst(x, y, k * 0.92, turn, '#f8c426');
    if (i % 2 === 0) hi += leafBurst(x - k * 0.2, y - k * 0.28, k * 0.5, turn + 0.4, '#fddc58');
  }
  return shade + mid + hi;
}

// A birch trunk from base (x0, y0) to top (x1, y1), with dark bark ticks.
function birchTrunk(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, seed: number): string {
  const rnd = rng(seed);
  const len = Math.hypot(x1 - x0, y1 - y0);
  let ticks = '';
  const count = Math.round(len / 34);
  for (let i = 1; i < count; i++) {
    const t = (i + rnd() * 0.5) / count;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const w = w0 + (w1 - w0) * t;
    const fromLeft = rnd() > 0.45;
    const tx = fromLeft ? x - w : x + w;
    const reach = w * (0.5 + rnd() * 0.7) * (fromLeft ? 1 : -1);
    ticks += `<path d="M${n1(tx)},${n1(y)} q${n1(reach * 0.5)},${n1(-w * 0.35)} ${n1(reach)},${n1(-w * 0.05)} q${n1(-reach * 0.5)},${n1(w * 0.3)} ${n1(-reach)},${n1(w * 0.25)} Z" fill="#4b3a40"/>`;
  }
  return (
    poly([[x0 - w0, y0], [x1 - w1, y1], [x1 + w1, y1], [x0 + w0, y0]], '#f8ecd8') +
    poly([[x0 + w0 * 0.25, y0], [x1 + w1 * 0.25, y1], [x1 + w1, y1], [x0 + w0, y0]], '#eccab0') +
    ticks
  );
}

// ---------- rocks ----------

interface RockLook { top?: string; side?: string; dark?: string; foam?: boolean; rim?: string }

// A faceted boulder: lit top, mid left face, dark right face. (x, y) is its bottom-left.
function boulder(x: number, y: number, w: number, h: number, o: RockLook = {}): string {
  const top = o.top ?? ROCK_TOP;
  const side = o.side ?? ROCK_SIDE;
  const dark = o.dark ?? ROCK_DARK;
  const a: Pt = [x, y - h * 0.1];
  const b: Pt = [x + w * 0.12, y - h * 0.72];
  const c: Pt = [x + w * 0.42, y - h];
  const d: Pt = [x + w * 0.84, y - h * 0.86];
  const e: Pt = [x + w, y - h * 0.18];
  const f: Pt = [x + w * 0.9, y];
  const g: Pt = [x + w * 0.1, y];
  const k: Pt = [x + w * 0.56, y - h * 0.56];
  const m: Pt = [x + w * 0.5, y];
  return (
    (o.foam
      ? `<ellipse cx="${n1(x + w / 2)}" cy="${n1(y - h * 0.04)}" rx="${n1(w * 0.68)}" ry="${n1(h * 0.24)}" fill="none" stroke="${FOAM}" stroke-width="5" opacity="0.9"/>` +
        `<ellipse cx="${n1(x + w / 2)}" cy="${n1(y)}" rx="${n1(w * 0.58)}" ry="${n1(h * 0.16)}" fill="${WATER_LIGHT}"/>`
      : '') +
    poly([a, b, k, m, g], side) +
    poly([k, d, e, f, m], dark) +
    poly([b, c, d, k], top) +
    (o.rim ? `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])} L${n1(c[0])},${n1(c[1])} L${n1(d[0])},${n1(d[1])}" fill="none" stroke="${o.rim}" stroke-width="5" stroke-linejoin="round"/>` : '')
  );
}

// A raised terrace: the top outline pushed down by `drop` to make a cut face.
function terrace(top: Pt[], drop: number, topFill: string, face = `url(#${P}-face)`): string {
  let faces = '';
  for (let d = drop; d > 0; d -= 5) faces += blob(top.map(([x, y]): Pt => [x, y + d]), face);
  return faces + blob(top, topFill);
}

// ---------- fire ----------

// One flame tongue with a curled tip: base centered at (x, y), tip at (x + lean, y - h).
function tongue(x: number, y: number, w: number, h: number, lean: number): string {
  const tx = x + lean;
  const ty = y - h;
  return (
    `M${n1(x - w / 2)},${n1(y)} C${n1(x - w * 0.8)},${n1(y - h * 0.34)} ${n1(x - w * 0.1 + lean * 0.2)},${n1(y - h * 0.5)} ${n1(x + lean * 0.55 - w * 0.12)},${n1(y - h * 0.76)} ` +
    `Q${n1(tx - lean * 0.2 - w * 0.06)},${n1(ty + h * 0.1)} ${n1(tx)},${n1(ty)} ` +
    `C${n1(tx + w * 0.16)},${n1(ty + h * 0.22)} ${n1(x + lean * 0.3 + w * 0.42)},${n1(y - h * 0.6)} ${n1(x + lean * 0.2 + w * 0.46)},${n1(y - h * 0.4)} ` +
    `C${n1(x + w * 0.78)},${n1(y - h * 0.2)} ${n1(x + w * 0.62)},${n1(y - h * 0.05)} ${n1(x + w / 2)},${n1(y)} Z `
  );
}

type Tongue = [number, number, number, number, number];

// Flames as four nested color layers, each tongue shrunk toward its base.
function fire(tongues: Tongue[], colors: string[] = ['#e8452c', '#f6782a', '#fcae34', '#ffe36a']): string {
  return colors
    .map((color, i) => {
      const k = 1 - i * 0.2;
      return `<path d="${tongues.map(([x, y, w, h, lean]) => tongue(x, y + 4, w * (1 - i * 0.14), h * k, lean * k)).join('')}" fill="${color}"/>`;
    })
    .join('');
}

// ---------- layers ----------

function skyAndMountains(): string {
  const cloud = (x: number, y: number, w: number, color: string, op: number) =>
    `<path d="M${x},${y} q${w * 0.12},${-w * 0.09} ${w * 0.26},${-w * 0.05} q${w * 0.1},${-w * 0.1} ${w * 0.3},${-w * 0.03} q${w * 0.2},${-w * 0.02} ${w * 0.44},${w * 0.08} Z" fill="${color}" opacity="${op}"/>`;
  return (
    `<rect width="${STAGE_W}" height="300" fill="url(#${P}-sky)"/>` +
    cloud(480, 34, 150, '#fbb9a8', 0.8) + cloud(885, 34, 190, '#fcc09a', 0.85) + cloud(1115, 72, 110, '#fcc09a', 0.6) +
    `<circle cx="738" cy="88" r="120" fill="url(#${P}-sun)"/>` +
    '<circle cx="738" cy="88" r="39" fill="#fff4a8"/>' +
    '<path d="M640,112 q60,-10 120,-4 q50,-6 110,4 q-60,8 -120,5 q-60,6 -110,-5 Z" fill="#f9a86a" opacity="0.85"/>' +
    flyingBird(852, 48, 1.1, '#5a3a3c') + flyingBird(944, 70, 0.9, '#5a3a3c') +
    // pale back range, then the two purple peaks with a lit western face
    blob([[560, 150], [640, 118], [720, 128], [800, 104], [880, 96], [960, 122], [1000, 160]], '#e58a86') +
    poly([[250, 200], [330, 150], [420, 110], [530, 62], [600, 98], [680, 132], [790, 160], [790, 200]], '#a8639f') +
    poly([[530, 62], [600, 98], [680, 132], [790, 160], [600, 170], [520, 130]], '#8a579a') +
    poly([[760, 170], [900, 110], [1030, 55], [1150, 98], [1290, 150], [1400, 200], [760, 200]], '#9a5fa6') +
    poly([[760, 170], [900, 110], [1030, 55], [1000, 110], [930, 150], [860, 172]], '#c5709a') +
    blob([[640, 160], [760, 140], [880, 158], [1010, 150], [1160, 170], [1320, 190], [1320, 260], [640, 260]], '#8f5c9c') +
    blob([[700, 190], [860, 176], [1000, 182], [1140, 196], [1300, 214], [1300, 270], [700, 270]], '#7c5690') +
    '<path d="M790,200 q110,-22 250,-8 q-120,2 -250,20 Z" fill="#e9a05c" opacity="0.85"/>'
  );
}

function ruins(): string {
  const c = '#5f4a88';
  return (
    `<path d="M536,172 V132 h9 v-10 h8 v12 h7 V118 h6 v-8 h10 v8 h44 v-6 h12 v8 h5 V172 h-12 V140 q-9,-16 -18,0 V172 h-9 V140 q-9,-16 -18,0 V172 h-9 V146 q-7,-10 -13,0 V172 Z" fill="${c}"/>` +
    `<path d="M644,172 v-16 h8 v-6 h8 v22 Z M500,172 v-10 h8 v10 Z" fill="${c}"/>`
  );
}

function farHills(): string {
  const far = rng(41);
  let ridgePines = '';
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = 668 + t * 270 + far() * 6;
    const y = 190 + t * 50 + far() * 4;
    ridgePines += pine(x, y, 20 + far() * 16, { dark: '#55607a', light: 0 });
  }
  for (let i = 0; i < 7; i++) ridgePines += pine(478 + i * 9 + far() * 4, 172, 16 + far() * 12, { dark: '#5d5a86', light: 0 });
  return (
    // far bank hill on the left, stepping down to the river mouth
    blob([[280, 200], [400, 162], [540, 164], [680, 178], [800, 208], [950, 236], [960, 262], [280, 330]], '#8a9434') +
    blob([[420, 196], [560, 178], [700, 192], [810, 222], [700, 226], [560, 214]], GRASS_BRIGHT) +
    ruins() + ridgePines +
    blob([[520, 236], [700, 230], [880, 244], [930, 252], [760, 266], [600, 266]], '#7d7f3c') +
    blob([[540, 250], [700, 246], [860, 252], [700, 270], [600, 276]], '#666d3c') +
    // far right bank, before the forest
    blob([[930, 262], [1060, 226], [1220, 210], [1420, 230], [1420, 420], [930, 420]], '#84902f') +
    blob([[960, 262], [1070, 240], [1180, 240], [1100, 262], [990, 276]], GRASS_LIT)
  );
}

function land(): string {
  return (
    `<rect y="270" width="${STAGE_W}" height="${STAGE_H - 270}" fill="${GRASS}"/>` +
    // lit slopes on the left bank and the far right meadow
    blob([[0, 390], [160, 400], [420, 470], [600, 470], [700, 520], [560, 600], [300, 560], [0, 540]], GRASS_MID) +
    blob([[1500, 450], [1700, 440], [2000, 470], [2000, 700], [1820, 690], [1640, 600]], '#727a2c') +
    blob([[1560, 470], [1720, 462], [1780, 500], [1660, 520]], GRASS_MID) +
    blob([[1720, 520], [1900, 540], [2000, 560], [2000, 660], [1850, 650]], GRASS_DARK)
  );
}

const NEAR_BANK: Pt[] = [
  [940, 244], [780, 272], [650, 290], [606, 312], [636, 346], [690, 386], [770, 424], [860, 452], [960, 480],
  [1080, 522], [1180, 570], [1262, 606], [1316, 652], [1384, 700], [1450, 742], [1498, 800], [1552, 862],
  [1604, 924], [1652, 992], [1700, 1060], [1744, 1140],
];
const FAR_BANK: Pt[] = [
  [2010, 1140], [2010, 812], [1906, 760], [1832, 702], [1744, 652], [1690, 612], [1560, 580], [1496, 540],
  [1400, 492], [1320, 468], [1200, 440], [1050, 410], [944, 386], [870, 370], [800, 346], [738, 326],
  [722, 304], [790, 280], [884, 262], [990, 240],
];

function riverWater(): string {
  const rnd = rng(77);
  let glints = '';
  for (let i = 0; i < 22; i++) {
    const y = 296 + i * 5.4;
    const x = 668 + (i > 8 ? (i - 8) * 5 : 0) + rnd() * 50;
    const w = 26 + rnd() * 60;
    glints += `<path d="M${n1(x)},${n1(y)} h${n1(w)}" stroke="${i % 3 ? '#f2e08a' : '#fdf2b4'}" stroke-width="3.4" stroke-linecap="round" opacity="0.9"/>`;
  }
  const ripple = (pts: Pt[], w = 3, op = 0.85) => line(pts, FOAM, w, `opacity="${op}"`);
  return (
    blob([...NEAR_BANK, ...FAR_BANK], WATER) +
    // pale far reach, catching the sunset
    blob([[940, 244], [780, 272], [650, 290], [606, 312], [640, 348], [700, 390], [820, 404], [880, 372], [800, 346], [738, 326], [722, 304], [790, 280], [884, 262], [990, 240]], WATER_LIGHT) +
    blob([[640, 300], [760, 296], [820, 352], [800, 410], [700, 400], [640, 350]], WATER_PALE, 'opacity="0.55"') +
    glints +
    // light and deep bands following the flow
    blob([[820, 410], [960, 420], [1120, 450], [1290, 500], [1250, 520], [1100, 490], [940, 452]], WATER_LIGHT) +
    blob([[1100, 520], [1240, 548], [1420, 560], [1560, 640], [1480, 650], [1330, 600], [1200, 572]], WATER_DEEP, 'opacity="0.75"') +
    blob([[1420, 640], [1600, 640], [1760, 690], [1860, 760], [1700, 740], [1540, 700]], WATER_LIGHT, 'opacity="0.8"') +
    blob([[1600, 900], [1800, 880], [2000, 900], [2000, 1010], [1830, 960], [1660, 980]], WATER_DEEP, 'opacity="0.7"') +
    blob([[1700, 1000], [1860, 980], [2000, 1040], [2000, 1131], [1750, 1131]], '#2f9aa0') +
    ripple([[700, 420], [800, 438], [900, 446]]) + ripple([[900, 420], [1010, 436], [1120, 470]], 2.4) +
    ripple([[1010, 470], [1100, 500], [1180, 520]], 2.4, 0.7) + ripple([[1320, 520], [1400, 514], [1440, 540], [1500, 560]], 3) +
    ripple([[1500, 600], [1580, 612], [1640, 650], [1720, 672]], 3) + ripple([[1420, 660], [1500, 670], [1580, 700]], 2.4, 0.7) +
    ripple([[1560, 640], [1640, 690], [1740, 720]], 2.4, 0.7) + ripple([[1640, 930], [1720, 950], [1790, 940]], 3) +
    ripple([[1850, 900], [1930, 916], [2000, 910]], 3) + ripple([[1880, 960], [1950, 980], [2000, 976]], 2.6, 0.7) +
    ripple([[1790, 850], [1880, 842], [1960, 860]], 3.4)
  );
}

function waterfall(): string {
  const fall = (x: number, y: number, w: number, h: number) =>
    `<path d="M${x},${y} q${w * 0.5},${-h * 0.5} ${w},${h * 0.1} q${w * 0.2},${h * 0.5} ${w * 0.16},${h} h${-w * 1.3} q${-w * 0.02},${-h * 0.6} ${w * 0.14},${-h * 1.1} Z" fill="url(#${P}-fall)"/>` +
    `<path d="M${x + w * 0.2},${y + h * 0.05} q${-w * 0.14},${h * 0.5} ${-w * 0.2},${h * 0.95} M${x + w * 0.55},${y - h * 0.1} q${w * 0.02},${h * 0.6} ${-w * 0.02},${h * 1.05} M${x + w * 0.88},${y + h * 0.05} q${w * 0.14},${h * 0.5} ${w * 0.12},${h * 0.95}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`;
  const froth = (pts: Pt[]) => blob(pts, FOAM);
  return (
    // upper ledge
    fall(1530, 770, 110, 60) + fall(1640, 760, 90, 56) + fall(1790, 800, 70, 44) +
    froth([[1500, 822], [1560, 806], [1640, 818], [1740, 806], [1800, 822], [1870, 838], [1800, 852], [1690, 842], [1600, 850], [1520, 842]]) +
    blob([[1560, 840], [1700, 834], [1850, 850], [1880, 900], [1700, 880], [1580, 880]], '#8fd6e0') +
    // lower ledge
    fall(1690, 850, 120, 66) + fall(1610, 880, 70, 40) +
    froth([[1590, 902], [1650, 880], [1700, 904], [1790, 896], [1880, 880], [1900, 900], [1830, 922], [1720, 930], [1640, 924]]) +
    line([[1880, 836], [1930, 826], [1990, 834]], FOAM, 6) + line([[1500, 800], [1470, 806], [1450, 800]], FOAM, 5)
  );
}

function riverRocks(): string {
  const far = { top: '#b98f8a', side: '#96748a', dark: '#77607c' };
  return (
    boulder(716, 342, 58, 44, far) + boulder(778, 362, 70, 26, far) + boulder(868, 396, 84, 54) + boulder(934, 414, 70, 26, far) +
    boulder(1336, 496, 66, 30) + boulder(1412, 514, 64, 34) + boulder(1456, 536, 134, 74) + boulder(1506, 592, 84, 56) +
    boulder(1562, 618, 142, 96) + boulder(1650, 624, 116, 50) + boulder(1310, 612, 112, 58, { foam: true }) +
    boulder(1382, 616, 92, 40, { foam: true }) + boulder(1706, 700, 84, 46) + boulder(1756, 738, 116, 66) +
    boulder(1832, 812, 176, 106) + boulder(1940, 838, 80, 64)
  );
}

function fallsRocks(): string {
  return (
    boulder(1518, 764, 76, 52) + boulder(1734, 806, 88, 56, { foam: true }) + boulder(1640, 888, 104, 68, { foam: true }) +
    boulder(1370, 804, 142, 104, { side: '#8e7084' }) + boulder(1474, 884, 180, 114) + boulder(1444, 906, 84, 62, { side: '#8e7084' })
  );
}

function burningForest(): string {
  const greens: Array<[number, number, number]> = [
    [1338, 300, 290], [1380, 290, 270], [1296, 300, 250], [1260, 310, 240], [1218, 330, 290], [1180, 350, 270],
    [1130, 345, 205], [1085, 345, 190], [1040, 350, 232], [1000, 345, 165], [968, 330, 110],
  ];
  const burnt = rng(19);
  let silhouettes = '';
  for (let i = 0; i < 11; i++) silhouettes += pine(962 + i * 21 + burnt() * 8, 362 + burnt() * 4, 26 + burnt() * 22, { dark: '#7c2a26', light: 0 });
  let rightRow = '';
  for (let i = 0; i < 17; i++) {
    const x = 1446 + i * 34 + burnt() * 10;
    rightRow += pine(x, 420 + (x - 1440) * 0.04 + burnt() * 8, 56 + burnt() * 44 + (i > 9 ? 16 : 0), { dark: i % 3 ? '#8a2c26' : '#6f2428', light: 0, spread: 0.26 });
  }
  const back = ['#d6402e', '#ee5a2c', '#f6822c', '#fbac38'];
  const front = ['#f4762a', '#fbaa34', '#ffd95a', '#fff0a0'];
  return (
    // smoke bank, glowing red where it meets the fire
    `<path d="M1290,0 H2000 V440 H1420 L1380,300 Q1330,250 1340,200 Q1290,170 1310,120 Q1300,60 1290,0 Z" fill="url(#${P}-smoke)"/>` +
    [[1330, 150, 60], [1380, 90, 70], [1450, 50, 80], [1560, 30, 90], [1700, 40, 100], [1320, 210, 50], [1420, 180, 70]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6b4656"/>`).join('') +
    [[1420, 20, 50], [1500, 90, 60], [1640, 10, 70], [1820, 30, 80]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7a5262"/>`).join('') +
    pineList(greens, { dark: '#264a30', lit: '#3d6a38' }) +
    // back wall of flame on the right, tallest behind the vortex
    fire([[1250, 392, 100, 120, 10], [1310, 400, 90, 96, 14]]) +
    pineList([[1244, 402, 120], [1286, 410, 96], [1326, 416, 84]], { dark: '#264a30', lit: '#3d6a38' }) +
    fire([
      [1440, 430, 150, 280, -10], [1510, 430, 260, 350, 14], [1590, 436, 170, 240, 50], [1670, 436, 170, 170, 70],
      [1760, 440, 170, 180, 80], [1850, 440, 170, 150, 70], [1930, 444, 170, 200, 80], [2010, 444, 140, 170, 50],
    ], back) +
    fire([
      [1470, 436, 130, 220, 10], [1524, 440, 190, 300, 10], [1620, 440, 130, 150, 50], [1710, 444, 140, 120, 60],
      [1800, 444, 140, 130, 60], [1890, 448, 140, 110, 56], [1970, 448, 140, 140, 60],
    ], front) +
    `<path d="M1440,444 V400 Q1500,372 1560,392 T1700,396 T1850,404 T2000,400 V444 Z" fill="#ffe46a"/>` +
    // the patch across the river
    `<ellipse cx="1080" cy="340" rx="170" ry="70" fill="url(#${P}-fireglow)"/>` +
    fire([
      [985, 364, 80, 70, -16], [1030, 364, 84, 104, 16], [1080, 364, 90, 86, 24], [1130, 364, 100, 150, 14],
      [1180, 364, 84, 104, 30], [1216, 362, 70, 76, 24],
    ]) +
    silhouettes +
    blob([[950, 360], [1100, 358], [1240, 366], [1270, 376], [1100, 378], [960, 372]], '#7a3a2e') +
    rightRow +
    blob([[1420, 424], [1600, 428], [1800, 436], [2000, 446], [2000, 462], [1700, 452], [1440, 444]], '#7c3428') +
    sparkles(1380, 60, 240, 200, 6, '#ffd75a', 23)
  );
}

// The funnel of wind over the fire, drawn as shrinking tilted rings from rim to tip.
function windVortex(): string {
  const rings: Array<[number, number, number, number, number]> = [
    [1322, 236, 166, 80, 22], [1346, 264, 140, 64, 24], [1372, 294, 112, 50, 26], [1394, 322, 84, 37, 28],
    [1404, 350, 58, 25, 20], [1400, 375, 38, 16, 10], [1386, 395, 22, 10, 0],
  ];
  const fills = ['#a892d0', '#d9d0f2', '#a8d2ea', '#e6e0f8', '#bfe2f2', '#eef6fb', '#ffffff'];
  let body = '';
  let strokes = '';
  rings.forEach(([cx, cy, rx, ry, rot], i) => {
    const t = `transform="rotate(${rot} ${cx} ${cy})"`;
    body += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fills[i]}" opacity="${i === 0 ? 0.5 : 0.72}" ${t}/>`;
    // near lip in white, far lip in sky or lilac, and a short inner streak
    strokes +=
      `<path d="M${cx - rx},${cy} A${rx},${ry} 0 0 0 ${n1(cx + rx * 0.86)},${n1(cy + ry * 0.5)}" fill="none" stroke="#ffffff" stroke-width="${n1(9 - i)}" stroke-linecap="round" ${t}/>` +
      `<path d="M${n1(cx - rx * 0.96)},${n1(cy - ry * 0.28)} A${rx},${ry} 0 0 1 ${n1(cx + rx * 0.7)},${n1(cy - ry * 0.71)}" fill="none" stroke="${i % 2 ? '#d9c2f6' : '#a8e2f4'}" stroke-width="${n1(6 - i * 0.6)}" stroke-linecap="round" ${t}/>` +
      `<path d="M${n1(cx - rx * 0.6)},${n1(cy + ry * 0.36)} A${n1(rx * 0.74)},${n1(ry * 0.6)} 0 0 0 ${n1(cx + rx * 0.5)},${n1(cy + ry * 0.4)}" fill="none" stroke="${i % 2 ? '#8fd0ee' : '#c8b0ee'}" stroke-width="${n1(5 - i * 0.5)}" stroke-linecap="round" opacity="0.9" ${t}/>`;
  });
  return (
    `<g filter="url(#glow)">` +
    body +
    '<ellipse cx="1318" cy="232" rx="104" ry="36" fill="#6a4f90" opacity="0.8" transform="rotate(22 1318 232)"/>' +
    '<ellipse cx="1330" cy="240" rx="62" ry="18" fill="#c4b0e6" opacity="0.85" transform="rotate(22 1330 240)"/>' +
    strokes +
    // wisps thrown off the rim
    line([[1166, 250], [1160, 200], [1210, 162], [1290, 150]], '#ffffff', 6) +
    line([[1186, 280], [1172, 236], [1196, 200]], '#a8e2f4', 4) +
    line([[1236, 134], [1290, 128], [1350, 142]], '#ffffff', 3, 'opacity="0.8"') +
    line([[1486, 262], [1500, 310], [1482, 356], [1440, 396]], '#ffffff', 5) +
    line([[1468, 310], [1470, 346], [1440, 376]], '#ffcf8a', 5, 'opacity="0.9"') +
    // tail curling out of the tip toward the caster
    line([[1386, 400], [1372, 424], [1322, 434], [1250, 426]], '#ffffff', 7) +
    line([[1404, 396], [1396, 440], [1336, 456], [1264, 446]], '#ffb25a', 6, 'opacity="0.9"') +
    line([[1420, 380], [1440, 420], [1400, 452], [1330, 470]], '#a8e2f4', 4) +
    '</g>'
  );
}

// Ribbons of drawn heat and wind fanning from the staff tip to the vortex.
function spellRibbons(staff: Pt): string {
  const rnd = rng(131);
  const [sx, sy] = staff;
  const count = 15;
  let strands = '';
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const hot = t > 0.3 && t < 0.72;
    const wave = (rnd() - 0.5) * 110;
    const d =
      `M${sx},${sy} C${n1(sx + 10 + 60 * t)},${n1(sy - 120 + 70 * t)} ${n1(sx + 120 + 40 * t)},${n1(sy - 215 + 110 * t)} ${n1(sx + 280)},${n1(sy - 190 + 110 * t + wave * 0.4)} ` +
      `S${n1(sx + 450)},${n1(sy - 150 + 70 * t + wave)} ${n1(1430 - 90 * t + rnd() * 40)},${n1(392 + 70 * t + (rnd() - 0.5) * 30)}`;
    const color = hot ? (i % 2 ? '#ffb84a' : '#ffe08a') : i % 3 === 0 ? '#e8fffb' : TEAL_GLOW;
    strands += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n1(2 + rnd() * 3.4 + (hot ? 1.4 : 0))}" stroke-linecap="round" opacity="${n1(0.75 + rnd() * 0.25)}"/>`;
  }
  return (
    `<g filter="url(#glow)">` +
    line([[sx + 190, sy - 120], [sx + 320, sy - 150], [sx + 460, sy - 130], [sx + 590, sy - 170]], '#ff9a3a', 12, 'opacity="0.6"') +
    strands +
    line([[sx + 60, sy - 40], [sx + 200, sy - 80], [sx + 380, sy - 70], [sx + 520, sy - 120]], '#bffff2', 3, 'opacity="0.8"') +
    '</g>'
  );
}

function leftBankTerraces(): string {
  const rockFace = '#c88d6c';
  return (
    // contour steps down the knoll, greener at the top
    terrace([[286, 264], [380, 250], [432, 270], [444, 298], [380, 304], [290, 300]], 22, '#a9a62c') +
    terrace([[296, 316], [400, 302], [470, 314], [494, 348], [420, 356], [300, 350]], 30, GRASS_BRIGHT) +
    blob([[340, 318], [410, 312], [452, 328], [390, 338]], '#dcc23a') +
    terrace([[236, 374], [400, 356], [500, 364], [534, 402], [450, 416], [250, 414]], 34, GRASS_LIT) +
    terrace([[380, 426], [520, 414], [640, 422], [694, 452], [600, 472], [420, 466]], 30, GRASS_LIT) +
    // rock faces above the river bend
    poly([[640, 404], [690, 392], [730, 420], [740, 470], [690, 476], [650, 440]], '#9a7086') +
    poly([[640, 404], [690, 392], [720, 414], [680, 424]], '#b98f86') +
    poly([[720, 440], [790, 424], [850, 446], [856, 484], [760, 490], [730, 470]], '#8e6a82') +
    poly([[720, 440], [790, 424], [850, 446], [800, 456]], '#b98f86') +
    // deer meadow and the rock steps below it
    blob([[100, 430], [260, 420], [420, 462], [460, 510], [380, 548], [200, 548], [100, 510]], GRASS_LIT) +
    terrace([[150, 528], [300, 508], [400, 526], [436, 560], [330, 584], [190, 588]], 36, '#b3a62a', rockFace) +
    terrace([[190, 598], [280, 576], [326, 592], [352, 640], [280, 658], [196, 650]], 40, '#a99d2a', rockFace) +
    terrace([[236, 664], [320, 644], [354, 664], [356, 688], [290, 698]], 28, '#a09629', '#a57a80')
  );
}

interface DeerLook { antlers?: boolean; grazing?: boolean }

// A deer facing right, feet at (x, y). At s = 1 it stands about 100 tall to the head.
function deerShape(x: number, y: number, s: number, o: DeerLook = {}): string {
  const coat = '#b9743a';
  const dark = '#8f5730';
  const torso = o.grazing
    ? 'M-36,-48 C-38,-62 -20,-66 0,-62 C16,-62 26,-56 32,-44 L44,-22 L54,-12 L50,-5 L40,-9 L28,-28 C24,-34 20,-36 16,-35 C2,-31 -16,-32 -28,-36 C-34,-38 -36,-42 -36,-48 Z'
    : 'M-36,-48 C-38,-62 -20,-66 0,-62 C12,-60 20,-64 25,-76 L30,-96 L38,-104 L54,-95 L53,-88 L42,-85 L38,-68 C36,-52 30,-40 16,-36 C2,-32 -16,-32 -28,-36 C-34,-38 -36,-42 -36,-48 Z';
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M-22,-38 L-21,0 h5 L-14,-36 Z M12,-38 L13,0 h5 L21,-38 Z" fill="${dark}"/>` +
    `<path d="M-33,-42 L-36,-20 L-32,0 h5 L-28,-20 L-22,-38 Z M20,-40 L25,-20 L23,0 h5 L31,-22 L28,-42 Z" fill="${coat}"/>` +
    `<path d="${torso}" fill="${coat}"/>` +
    '<path d="M-28,-37 C-14,-33 4,-33 16,-36 C6,-40 -14,-40 -28,-37 Z" fill="#e8c9a0"/>' +
    '<path d="M-37,-52 l-7,8 l6,2 Z" fill="#f6ead8"/>' +
    (o.grazing ? '<path d="M38,-24 l-2,-10 l7,6 Z" fill="#8f5730"/>' : '<path d="M33,-100 l-7,-8 l11,2 Z" fill="#8f5730"/><circle cx="43" cy="-96" r="1.6" fill="#33283d"/>') +
    '<circle cx="-18" cy="-54" r="2" fill="#f6dfb0"/><circle cx="-8" cy="-57" r="2" fill="#f6dfb0"/><circle cx="2" cy="-53" r="2" fill="#f6dfb0"/><circle cx="-12" cy="-47" r="2" fill="#f6dfb0"/><circle cx="-26" cy="-48" r="2" fill="#f6dfb0"/>' +
    (o.antlers
      ? '<path d="M34,-103 C30,-118 20,-122 16,-134 M31,-116 L40,-130 M25,-122 L16,-118 M38,-103 C44,-116 54,-120 58,-134 M43,-116 L36,-128 M50,-122 L60,-118" fill="none" stroke="#f3dcae" stroke-width="2.6" stroke-linecap="round"/>'
      : '') +
    '</g>'
  );
}

function birchGrove(): string {
  const branch = (pts: Pt[], w: number) => line(pts, '#6b4a3c', w);
  return (
    // dark understory at the left edge and behind the trunks
    blob([[0, 250], [120, 270], [250, 300], [300, 400], [200, 430], [60, 420], [20, 560], [0, 580]], '#3f5a2a') +
    blob([[0, 330], [90, 350], [200, 344], [240, 400], [100, 420], [0, 420]], '#2f4a28') +
    pineList([[262, 420, 250], [226, 400, 130]], { dark: '#2f4f2c', lit: '#44682f' }) +
    branch([[150, 250], [200, 170], [280, 80], [340, 20]], 7) + branch([[236, 130], [300, 110], [360, 60]], 4) +
    branch([[60, 220], [30, 170], [0, 150]], 5) + branch([[214, 300], [260, 250], [320, 228]], 4) +
    leafClump(30, 120, 70, 3) + leafClump(20, 290, 46, 5) + leafClump(390, 60, 90, 7) + leafClump(330, 130, 60, 9) +
    birchTrunk(70, 548, 66, 150, 22, 19, 11) +
    birchTrunk(206, 410, 214, 120, 10, 8, 13) +
    birchTrunk(254, 418, 300, 180, 9, 7, 17) +
    leafClump(110, 110, 80, 21) + leafClump(210, 60, 80, 23) +
    birchTrunk(112, 700, 152, 60, 27, 16, 19) +
    leafClump(60, 60, 70, 25) + leafClump(150, 30, 70, 27) + leafClump(250, 30, 70, 29) +
    leafClump(236, 228, 62, 31) + leafClump(280, 278, 40, 33) + leafClump(180, 250, 34, 35) + leafClump(430, 20, 50, 37) +
    leafClump(0, 210, 50, 39) + leafClump(10, 262, 40, 49) + leafClump(300, 196, 44, 41) + leafClump(170, 150, 50, 43) + leafClump(330, 24, 60, 45)
  );
}

// ---------- spell circle and caster ----------

const CIRCLE: Pt = [757, 704];
const SQUASH = 0.515;

function ring(rx: number, stroke: string, width: number, extra = '', dy = 0): string {
  return `<ellipse cx="${CIRCLE[0]}" cy="${CIRCLE[1] + dy}" rx="${rx}" ry="${n1(rx * SQUASH)}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
}

function onRing(rx: number, deg: number, dy = 0): Pt {
  const a = (deg * Math.PI) / 180;
  return [CIRCLE[0] + Math.cos(a) * rx, CIRCLE[1] + dy + Math.sin(a) * rx * SQUASH];
}

// Rune glyphs laid around the band between the two gold rings.
function runeBand(rx: number): string {
  const rnd = rng(211);
  const shapes = [
    'M-6,-9 V9 M-6,-9 H5 V0 H-6 M5,0 V9', 'M-6,9 V-9 L6,9 V-9', 'M-6,-9 H6 V9 H-6 Z M-6,0 H6', 'M0,-9 V9 M-6,-4 L6,4',
    'M-6,-9 V9 H6 M-6,0 H3', 'M-6,9 L0,-9 L6,9 M-3,2 H3', 'M-5,-9 H5 M0,-9 V9 M-5,9 H5', 'M-6,-9 L6,-9 L-6,9 L6,9',
  ];
  let s = '';
  const arcs: Array<[number, number, number]> = [[-158, -108, 8], [-66, -16, 9], [16, 64, 8], [108, 162, 10]];
  arcs.forEach(([from, to, count]) => {
    for (let i = 0; i < count; i++) {
      const deg = from + ((to - from) * i) / (count - 1);
      const [x, y] = onRing(rx, deg);
      s += `<path d="${shapes[Math.floor(rnd() * shapes.length)]}" transform="translate(${n1(x)} ${n1(y)}) scale(0.86 ${n1(0.86 * (SQUASH + 0.22))}) rotate(${n1(deg + 90)})" fill="none" stroke="${GOLD_HOT}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  });
  return s;
}

// A faceted crystal marker pointing along (dx, dy).
function crystal(x: number, y: number, size: number, deg: number): string {
  const u = size;
  return (
    `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${deg})">` +
    `<path d="M${u},0 L${u * 0.1},${-u * 0.5} L${-u * 0.5},${-u * 0.34} L${-u * 0.5},${u * 0.34} L${u * 0.1},${u * 0.5} Z" fill="${GOLD_GLOW}" fill-opacity="0.42" stroke="${GOLD_GLOW}" stroke-width="3.4" stroke-linejoin="round"/>` +
    `<path d="M${u},0 L${-u * 0.5},${-u * 0.34} M${u},0 L${-u * 0.5},${u * 0.34} M${u},0 L${-u * 0.5},0 M${u * 0.1},${-u * 0.5} L${-u * 0.1},0 L${u * 0.1},${u * 0.5}" fill="none" stroke="${GOLD_HOT}" stroke-width="1.8"/>` +
    '</g>'
  );
}

function pillar(x: number, y0: number, y1: number, w: number, kind: 'gold' | 'teal' | 'down'): string {
  return `<path d="M${x},${y0} L${x + w / 2},${y1} L${x - w / 2},${y1} Z" fill="url(#${P}-pillar-${kind})"/>`;
}

function spellCircle(): string {
  const [cx, cy] = CIRCLE;
  const spokes = Array.from({ length: 16 }, (_, i) => {
    const [x0, y0] = onRing(40, i * 22.5, -4);
    const [x1, y1] = onRing(156, i * 22.5, -4);
    return `M${n1(x0)},${n1(y0)} L${n1(x1)},${n1(y1)}`;
  }).join(' ');
  const swirl = (deg: number, r0: number, r1: number) => {
    const pts: Pt[] = [0, 20, 40, 62].map((d, i) => onRing(r0 + ((r1 - r0) * i) / 3, deg + d, -4));
    const [bx, by] = pts[0];
    return line(pts, TEAL_GLOW, 5) + `<circle cx="${n1(bx)}" cy="${n1(by)}" r="6" fill="none" stroke="#d8fff8" stroke-width="3"/>`;
  };
  const tick = (deg: number) => {
    const [x0, y0] = onRing(262, deg);
    const [x1, y1] = onRing(328, deg);
    return `M${n1(x0)},${n1(y0)} L${n1(x1)},${n1(y1)}`;
  };
  const emblem = (deg: number, inner: string) => {
    const [x, y] = onRing(296, deg);
    return (
      `<path d="M${n1(x)},${n1(y - 30)} L${n1(x + 42)},${n1(y)} L${n1(x)},${n1(y + 30)} L${n1(x - 42)},${n1(y)} Z" fill="#6f7a28" fill-opacity="0.55" stroke="${GOLD_GLOW}" stroke-width="2.6"/>` +
      `<g transform="translate(${n1(x)} ${n1(y)})">${inner}</g>`
    );
  };
  const [lx, ly] = onRing(350, 182);
  const [rx, ry] = onRing(350, -2);
  const [tx, ty] = onRing(338, -93);
  const [bx, by] = onRing(366, 82);
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="330" ry="170" fill="#5f6a26" opacity="0.35"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="400" ry="216" fill="url(#${P}-haze)"/>` +
    `<ellipse cx="${cx}" cy="${cy - 4}" rx="200" ry="104" fill="url(#${P}-circle)"/>` +
    `<g filter="url(#glow-wide)" opacity="0.9">` + ring(328, '#ffb92e', 12) + ring(262, '#ffb92e', 7) + ring(160, '#5fe6d0', 8, '', -4) + '</g>' +
    '<g filter="url(#glow)">' +
    ring(378, GOLD_GLOW, 2.6, 'opacity="0.9" stroke-dasharray="520 60 300 40 420 70"', 8) +
    ring(328, GOLD_GLOW, 8) + ring(328, GOLD_HOT, 2.4) +
    ring(262, GOLD_GLOW, 5) + ring(262, GOLD_HOT, 1.6) +
    ring(214, '#ffe9a0', 1.6, 'opacity="0.8"', -2) +
    ring(160, '#d8fff4', 5, '', -4) + ring(118, TEAL_GLOW, 2.4, '', -4) + ring(76, '#d8fff8', 2.4, '', -4) + ring(40, TEAL_GLOW, 1.8, '', -4) +
    `<path d="${spokes}" stroke="#d8fff8" stroke-width="1.5" opacity="0.8"/>` +
    `<path d="${tick(180)} ${tick(0)} ${tick(-90)} ${tick(90)}" stroke="${GOLD_GLOW}" stroke-width="3"/>` +
    `<path d="M${n1(cx - 262)},${cy} H${n1(cx - 160)} M${n1(cx + 160)},${cy - 6} H${n1(cx + 262)}" stroke="${GOLD_HOT}" stroke-width="2.4"/>` +
    swirl(150, 150, 236) + swirl(250, 140, 226) + swirl(-20, 150, 240) + swirl(60, 150, 232) + swirl(200, 180, 250) +
    runeBand(296) +
    emblem(-93, '<path d="M0,-12 L6,0 L0,12 L-6,0 Z" fill="#fff3b8"/><circle r="3" fill="#ffffff"/>') +
    emblem(84, '<path d="M4,-13 A14,14 0 1 0 13,6 A11,11 0 0 1 4,-13 Z" fill="#fff8d8"/>') +
    `<circle cx="${n1(onRing(296, 180)[0])}" cy="${n1(onRing(296, 180)[1])}" r="13" fill="none" stroke="${GOLD_GLOW}" stroke-width="3"/>` +
    `<circle cx="${n1(onRing(296, 0)[0])}" cy="${n1(onRing(296, 0)[1])}" r="13" fill="none" stroke="${GOLD_GLOW}" stroke-width="3"/>` +
    crystal(lx, ly, 46, 180) + crystal(rx, ry, 46, 0) + crystal(tx, ty, 30, -90) + crystal(bx, by, 62, 90) +
    crystal(...onRing(372, 132), 26, 140) + crystal(...onRing(372, 28), 26, 24) +
    '</g>' +
    '<g filter="url(#glow)">' +
    pillar(456, 470, 650, 9, 'gold') + pillar(490, 430, 628, 7, 'teal') + pillar(590, 350, 600, 8, 'gold') + pillar(612, 420, 596, 6, 'gold') +
    pillar(815, 380, 566, 9, 'teal') + pillar(1126, 500, 700, 9, 'gold') + pillar(1142, 540, 690, 6, 'gold') +
    `<rect x="892" y="790" width="26" height="190" fill="url(#${P}-pillar-down)"/>` +
    '</g>' +
    sparkles(420, 480, 700, 80, 9, GOLD_HOT, 301) + sparkles(380, 760, 760, 200, 12, GOLD_HOT, 303) + sparkles(1020, 560, 120, 240, 5, GOLD_HOT, 307)
  );
}

// The caster, feet at (x, y): red cloak blown left, pale robe, staff raised to the right.
function caster(x: number, y: number): string {
  return (
    `<ellipse cx="${x - 30}" cy="${y + 4}" rx="70" ry="14" fill="#3f4a22" opacity="0.5" transform="rotate(-8 ${x} ${y})"/>` +
    `<g transform="translate(${x} ${y})">` +
    '<path d="M-20,2 l-6,-8 h14 l4,8 Z M12,0 l-2,-8 h14 l4,8 Z" fill="#33283d"/>' +
    '<path d="M-12,-50 L-22,-6 Q4,2 30,-7 L22,-52 Z" fill="#f5e8d4"/>' +
    '<path d="M8,-50 L10,-3 Q22,-4 30,-7 L22,-52 Z" fill="#d9c3b4"/>' +
    // cloak blown out to the left, with its gold hem
    '<path d="M2,-94 C-10,-90 -22,-78 -34,-66 C-50,-58 -70,-64 -88,-58 C-80,-50 -74,-42 -62,-36 C-44,-28 -20,-30 -2,-36 C14,-40 24,-52 26,-66 C28,-78 22,-90 14,-94 Z" fill="#c4342b"/>' +
    '<path d="M-34,-66 C-30,-52 -20,-42 -2,-36 C-20,-30 -44,-28 -62,-36 C-50,-44 -40,-54 -34,-66 Z" fill="#9a2528"/>' +
    '<path d="M-88,-58 C-80,-50 -74,-42 -62,-36 C-44,-28 -20,-30 -2,-36 C14,-40 24,-52 26,-66" fill="none" stroke="#f3b93a" stroke-width="3.4"/>' +
    // hood and raised arm
    '<path d="M-8,-94 C-10,-114 6,-124 17,-117 C27,-110 27,-96 20,-88 C12,-83 0,-85 -8,-94 Z" fill="#c4342b"/>' +
    '<path d="M-8,-94 C-10,-114 6,-124 17,-117 C6,-116 -2,-106 -2,-92 Z" fill="#a3282a"/>' +
    '<ellipse cx="13" cy="-101" rx="6.5" ry="9" fill="#4a1a26"/>' +
    '<path d="M16,-86 L44,-108 L50,-100 L24,-72 Z" fill="#b02c2a"/>' +
    '<circle cx="49" cy="-104" r="5" fill="#e8b898"/>' +
    '<path d="M-22,-66 l10,-12 l10,12 l-10,12 Z M-22,-66 h20 M-12,-78 v24" fill="none" stroke="#f3b93a" stroke-width="2"/>' +
    '<path d="M30,-12 L63,-142" stroke="#4a3328" stroke-width="5" stroke-linecap="round"/>' +
    '</g>' +
    `<circle cx="${x + 66}" cy="${y - 152}" r="46" fill="url(#${P}-staff)"/>` +
    `<path d="M${x + 66},${y - 174} L${x + 78},${y - 154} L${x + 66},${y - 134} L${x + 54},${y - 154} Z" fill="#f4fff8" stroke="#ffd75a" stroke-width="3.4" stroke-linejoin="round" filter="url(#glow)"/>` +
    `<path d="M${x + 66},${y - 208} V${y - 100} M${x + 20},${y - 154} H${x + 112} M${x + 36},${y - 184} L${x + 96},${y - 124} M${x + 96},${y - 184} L${x + 36},${y - 124}" stroke="#eaffff" stroke-width="1.6" opacity="0.7"/>`
  );
}

// ---------- foreground ----------

function foregroundTrees(): string {
  const look: PineLook = { dark: '#2c4a2a', lit: PINE_LIT, spread: 0.27, trunk: '#5a3430' };
  const shadow = (x: number, y: number, len: number, w: number) =>
    poly([[x - w * 0.4, y], [x + w * 0.5, y], [x - len + w, y + len * 0.62], [x - len - w, y + len * 0.5]], '#5c6424', 'opacity="0.75"');
  return (
    shadow(1243, 752, 190, 50) + shadow(1340, 798, 150, 40) + shadow(1380, 760, 260, 30) +
    pine(1243, 756, 250, look) + pine(1342, 802, 186, look) +
    pineList([[1762, 520, 150], [1800, 500, 104], [1842, 484, 100], [1960, 474, 124]], { dark: '#264528', lit: '#3f6430' }) +
    pine(1986, 672, 300, { dark: '#2c4a2a', lit: '#59762c', spread: 0.26 }) +
    pine(1896, 676, 380, { ...look, spread: 0.3 })
  );
}

function leftBoulders(): string {
  const top = '#b08e94';
  const lit = '#c79a86';
  const face = '#836a7c';
  const dark = '#62506a';
  const moss = '#7b7f2a';
  return (
    leafClump(216, 700, 62, 47) +
    // back boulder
    poly([[0, 722], [60, 706], [158, 716], [196, 770], [214, 850], [150, 880], [0, 880]], face) +
    poly([[0, 722], [60, 706], [158, 716], [196, 770], [120, 800], [0, 786]], top) +
    poly([[120, 800], [196, 770], [214, 850], [150, 880]], dark) +
    // grass shelf between the boulders
    blob([[0, 850], [120, 838], [230, 852], [180, 930], [0, 960]], moss) +
    // big middle boulder
    poly([[0, 900], [70, 838], [236, 790], [300, 812], [322, 900], [330, 1000], [250, 1131], [0, 1131]], face) +
    poly([[70, 838], [236, 790], [300, 812], [322, 900], [200, 872], [110, 890]], lit) +
    poly([[0, 900], [70, 838], [110, 890], [150, 990], [0, 1000]], top) +
    poly([[200, 872], [322, 900], [330, 1000], [250, 1131], [170, 1131], [150, 990], [110, 890]], dark) +
    poly([[0, 1000], [150, 990], [170, 1131], [0, 1131]], '#75606f') +
    blob([[90, 860], [200, 846], [232, 862], [150, 884]], moss, 'opacity="0.85"') +
    // front boulder
    poly([[150, 1131], [200, 990], [300, 928], [432, 924], [480, 1002], [500, 1131]], face) +
    poly([[200, 990], [300, 928], [432, 924], [480, 1002], [360, 1012]], lit) +
    poly([[360, 1012], [480, 1002], [500, 1131], [390, 1131]], dark) +
    blob([[236, 986], [290, 972], [300, 990], [250, 1002]], moss)
  );
}

function shrub(x: number, y: number, r: number, seed: number, color = '#a9a82c', hi = '#cdbf3a'): string {
  const rnd = rng(seed);
  let s = '';
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * rnd();
    const px = x + Math.cos(a) * r * rnd();
    const py = y + Math.sin(a) * r * 0.7 * rnd();
    const u = r * (0.3 + rnd() * 0.25);
    s += `<path d="M${n1(px)},${n1(py + u)} q${n1(-u * 1.1)},${n1(-u * 0.6)} ${n1(-u * 0.3)},${n1(-u * 1.7)} q${n1(u * 0.9)},${n1(u * 0.5)} ${n1(u * 0.3)},${n1(u * 1.7)} Z M${n1(px)},${n1(py + u)} q${n1(u * 1.1)},${n1(-u * 0.5)} ${n1(u * 0.5)},${n1(-u * 1.6)} q${n1(-u * 0.9)},${n1(u * 0.4)} ${n1(-u * 0.5)},${n1(u * 1.6)} Z" fill="${i % 2 ? hi : color}"/>`;
  }
  return s;
}

function foreground(): string {
  const look: PineLook = { dark: '#2a4a2a', lit: PINE_LIT, spread: 0.3, trunk: '#5a3430' };
  return (
    // darker turf along the bottom edge
    blob([[330, 1131], [420, 1000], [600, 940], [900, 960], [1200, 940], [1380, 1010], [1420, 1131]], '#72752a', 'opacity="0.7"') +
    blob([[1150, 900], [1210, 886], [1290, 910], [1280, 940], [1180, 940]], '#8f6f80') +
    blob([[1160, 898], [1210, 886], [1280, 908], [1220, 918]], ROCK_TOP) +
    flowers(0, 600, 80, 90, 9, 51) + flowers(190, 700, 110, 90, 10, 53) + flowers(310, 810, 180, 120, 16, 55) +
    flowers(440, 920, 160, 130, 14, 57) + flowers(1160, 720, 80, 40, 6, 59) + flowers(1260, 750, 60, 30, 4, 61) +
    flowers(1400, 840, 90, 40, 7, 63) + flowers(1150, 900, 70, 40, 6, 65) + flowers(1690, 505, 50, 26, 5, 67) +
    flowers(1090, 570, 110, 36, 6, 69) +
    shrub(1820, 650, 44, 71, '#b0a62c', '#d9b93a') + shrub(520, 1100, 90, 73) + shrub(450, 1120, 60, 75, '#8f9a2c', '#b5b232') +
    leftBoulders() +
    pine(1372, 1014, 240, look) +
    // rocks and trees at the bottom-right corner
    boulder(1560, 1016, 112, 100, { side: '#8e7084' }) +
    shrub(1610, 1060, 60, 77, '#a9a82c', '#d2bf3a') + shrub(1920, 1030, 56, 79, '#6f8a2c', '#93a832') +
    pine(1506, 1170, 300, look) +
    boulder(1920, 1150, 120, 106, { rim: '#f0a94a' }) +
    boulder(1640, 1160, 300, 186, { rim: '#f0a94a', side: '#9a7482', dark: '#6f5a70' }) +
    `<ellipse cx="1812" cy="988" rx="34" ry="7" fill="#5f4a60" opacity="0.6"/>` +
    kingfisher(1806, 988, 1.05)
  );
}

export function riverValleyScene(): string {
  const staff: Pt = [822, 592];
  return (
    defs() +
    skyAndMountains() +
    farHills() +
    land() +
    riverWater() +
    burningForest() +
    riverRocks() +
    pineList([[806, 312, 62], [836, 306, 64], [776, 322, 32], [858, 362, 62], [886, 348, 42], [906, 338, 46], [932, 332, 72], [956, 328, 50]], { dark: '#2c4f34', lit: '#3f6638' }) +
    pineList([[300, 272, 124], [350, 278, 140], [402, 288, 140], [462, 312, 164], [430, 332, 112], [520, 348, 108], [567, 362, 148], [540, 382, 92], [627, 408, 98], [380, 302, 92]], { dark: '#2c4f30', lit: '#3f6634' }) +
    leftBankTerraces() +
    deerShape(348, 500, 0.92, { antlers: true }) + deerShape(216, 503, 0.9, { grazing: true }) + deerShape(284, 520, 0.42) +
    waterfall() + fallsRocks() +
    windVortex() +
    birchGrove() +
    foregroundTrees() +
    spellCircle() +
    spellRibbons(staff) +
    caster(756, 744) +
    foreground()
  );
}
