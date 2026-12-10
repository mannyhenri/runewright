// The Storm Coast scene behind the replay viewer: a sunlit terraced meadow with a caster's rune
// circle on the left, a breaking sea under a storm front on the right, and a wind vortex fed by
// the spell. Every shape is measured off the design on the 2000 by 1131 stage.
import { rng } from '@runewright/render';

export const STORM_COAST_W = 1460;
export const STORM_COAST_H = 880;

const ID = 'replay-viewer';

const SEA = { shore: '#57b8cb', mid: '#2b93ab', deep: '#1f7c98', storm: '#33608c', streak: '#6fd0d8' };
const ROCK = { top: '#f09a6a', lit: '#977583', face: '#7e707d', dark: '#565a6e' };
const BOULDER = { top: '#c58d81', rim: '#f0a878', face: '#75606c', dark: '#544850' };
const GRASS = { lit: '#bdb133', mid: '#988f23', shade: '#6f7a28', dark: '#4f6529', deep: '#405a28' };
const CLIFF = { lit: '#c8935a', face: '#a07464', dark: '#74595f' };
const LEAF = { deep: '#eb9a14', mid: '#fdcb28', light: '#ffe066' };
const GOLD = '#ffd75a';
const GOLD_PALE = '#fff2b0';

type Pt = [number, number];

const n1 = (v: number) => v.toFixed(1);
const poly = (pts: string, fill: string, extra = '') => `<path d="M${pts} Z" fill="${fill}" ${extra}/>`;
const polyPts = (pts: Pt[], fill: string, extra = '') => poly(pts.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' '), fill, extra);
const stroke = (d: string, color: string, width: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// A stroke that tapers to a point at both ends: wave crests, wind streaks, light on water.
// A negative bend arcs it upward when drawn left to right.
function swoosh(x0: number, y0: number, x1: number, y1: number, bend: number, thick: number, fill: string, extra = ''): string {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const inner = bend - Math.sign(bend || 1) * thick;
  return (
    `<path d="M${n1(x0)},${n1(y0)} Q${n1(mx + nx * bend)},${n1(my + ny * bend)} ${n1(x1)},${n1(y1)} ` +
    `Q${n1(mx + nx * inner)},${n1(my + ny * inner)} ${n1(x0)},${n1(y0)} Z" fill="${fill}" ${extra}/>`
  );
}

// A band along part of a tilted ellipse, thickest in the middle and pointed at both ends.
function arcBand(cx: number, cy: number, rx: number, ry: number, tiltDeg: number, a0: number, a1: number, thick: number, fill: string, extra = ''): string {
  const STEPS = 28;
  const tilt = (tiltDeg * Math.PI) / 180;
  const at = (deg: number, k: number): Pt => {
    const a = (deg * Math.PI) / 180;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
  };
  const mean = (rx + ry) / 2;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS;
    const half = (Math.sin(Math.PI * u) ** 0.7 * thick) / 2 / mean;
    const deg = a0 + (a1 - a0) * u;
    outer.push(at(deg, 1 + half));
    inner.unshift(at(deg, 1 - half));
  }
  return polyPts([...outer, ...inner], fill, extra);
}

function star(x: number, y: number, u: number, color: string): string {
  const k = u * 0.22;
  return `<path d="M${n1(x)},${n1(y - u)} L${n1(x + k)},${n1(y - k)} L${n1(x + u)},${n1(y)} L${n1(x + k)},${n1(y + k)} L${n1(x)},${n1(y + u)} L${n1(x - k)},${n1(y + k)} L${n1(x - u)},${n1(y)} L${n1(x - k)},${n1(y - k)} Z" fill="${color}"/>`;
}

const stars = (list: Array<[number, number, number]>, color: string) => list.map(([x, y, u]) => star(x, y, u, color)).join('');

// Soft-edged ellipses scattered in a box: cloud banks.
function clump(cx: number, cy: number, w: number, h: number, count: number, colors: string[], seed: number): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = cx + (r() - 0.5) * w;
    const y = cy + (r() - 0.5) * h;
    const rx = w * (0.12 + r() * 0.1);
    s += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(rx * 0.62)}" fill="${colors[i % colors.length]}"/>`;
  }
  return s;
}

function defs(): string {
  const stops = (list: Array<[number, string, number?]>) =>
    list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
  return (
    '<defs>' +
    `<clipPath id="${ID}-scene-clip"><rect width="${STORM_COAST_W}" height="${STORM_COAST_H}"/></clipPath>` +
    `<linearGradient id="${ID}-sky" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#e98fb6'], [0.4, '#ee869c'], [0.75, '#f37c74'], [1, '#e0708c']])}</linearGradient>` +
    `<radialGradient id="${ID}-sunglow" cx="0.5" cy="0.5" r="0.5">${stops([[0, '#ffd070', 1], [0.45, '#feae5c', 0.95], [1, '#f8906a', 0]])}</radialGradient>` +
    `<linearGradient id="${ID}-storm" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#6b4672'], [0.45, '#5a446f'], [0.8, '#465282'], [1, '#3a5a86']])}</linearGradient>` +
    `<linearGradient id="${ID}-sea" x1="0" y1="0" x2="1" y2="0">${stops([[0, SEA.shore], [0.22, '#3f9fbc'], [0.45, '#2b7f9f'], [1, '#2389a2']])}</linearGradient>` +
    `<radialGradient id="${ID}-seadark" gradientUnits="userSpaceOnUse" cx="1220" cy="246" r="500" gradientTransform="translate(0 246) scale(1 0.46) translate(0 -246)">${stops([[0, '#3a5484', 0.95], [0.55, '#2f6a94', 0.75], [1, '#2389a2', 0]])}</radialGradient>` +
    `<radialGradient id="${ID}-disc" cx="0.5" cy="0.5" r="0.5">${stops([[0, '#b4f5d8', 0.9], [0.45, '#52cc98', 0.8], [0.8, '#48a060', 0.3], [1, '#48a060', 0]])}</radialGradient>` +
    `<radialGradient id="${ID}-ringglow" cx="0.5" cy="0.5" r="0.5">${stops([[0.55, '#ffcc30', 0], [0.8, '#ffc428', 0.28], [1, '#ffc428', 0]])}</radialGradient>` +
    `<linearGradient id="${ID}-pillar-teal" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#b8ffe0', 0], [0.5, '#b8ffe0', 0.75], [1, '#8ff0c8', 0.5]])}</linearGradient>` +
    `<linearGradient id="${ID}-pillar-gold" x1="0" y1="0" x2="0" y2="1">${stops([[0, GOLD, 0], [0.5, GOLD, 0.85], [1, GOLD, 0.5]])}</linearGradient>` +
    '</defs>'
  );
}

function skyAndMountains(): string {
  const ruin = '#6d5378';
  return (
    `<rect width="${STORM_COAST_W}" height="270" fill="url(#${ID}-sky)"/>` +
    `<ellipse cx="640" cy="128" rx="330" ry="120" fill="url(#${ID}-sunglow)"/>` +
    // Flat-bottomed evening clouds.
    '<path d="M580,46 C600,38 612,28 632,30 C644,18 672,20 682,34 C700,34 716,40 730,46 Z" fill="#f6a9bb" opacity="0.85"/>' +
    '<path d="M768,74 C790,68 800,56 822,58 C834,48 858,52 866,64 C880,66 892,70 902,74 Z" fill="#f9b596" opacity="0.8"/>' +
    swoosh(444, 78, 560, 80, -5, 6, '#f7a0a8', 'opacity="0.7"') +
    swoosh(690, 96, 800, 98, -4, 5, '#fcc07a', 'opacity="0.8"') +
    `<circle cx="632" cy="120" r="52" fill="#fff0a0" opacity="0.35"/>` +
    `<circle cx="632" cy="120" r="37" fill="#fdfab0"/>` +
    swoosh(596, 138, 760, 134, 5, 7, '#f79a62') +
    swoosh(540, 128, 628, 132, -4, 5, '#f8a068', 'opacity="0.8"') +
    // Layered mountains, far to near.
    poly('520,205 580,172 628,158 668,150 720,168 780,205', '#f2786c') +
    poly('330,205 392,156 436,128 465,112 498,134 548,160 610,186 660,205', '#b569a5') +
    poly('690,205 750,176 812,150 866,128 908,112 944,124 1000,156 1060,205', '#b368a4') +
    poly('724,205 790,170 850,160 900,178 960,205', '#cc6d9f') +
    poly('700,250 760,196 820,182 880,196 950,226 990,250', '#a369a8') +
    poly('690,255 740,222 800,212 870,226 930,255', '#826296') +
    // The ruined arches on the far ridge.
    poly('469,193 469,160 474,160 474,154 480,154 480,158 486,158 486,193', ruin) +
    poly('490,193 490,150 496,150 496,142 504,142 504,146 536,146 536,140 546,140 546,150 552,150 552,193 541,193 541,166 C541,154 527,154 527,166 L527,193 516,193 516,166 C516,154 501,154 501,166 L501,193', ruin) +
    poly('558,193 558,180 C558,172 577,172 577,180 L577,193 571,193 571,184 C571,180 564,180 564,184 L564,193', ruin) +
    bird(737, 82, 1) + bird(818, 101, 0.85)
  );
}

// A bird in flight seen side-on: two raised wings, body and tail.
function bird(x: number, y: number, s: number): string {
  const c = '#4a3340';
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M-2,2 C-8,-6 -14,-12 -20,-14 C-14,-6 -12,0 -8,6 Z" fill="${c}"/>` +
    `<path d="M2,0 C6,-8 14,-12 22,-10 C14,-6 10,0 6,6 Z" fill="${c}"/>` +
    `<path d="M-10,4 C-4,0 6,0 14,4 C8,8 -2,10 -14,12 Z" fill="${c}"/>` +
    '</g>'
  );
}

function farHeadland(): string {
  const silhouettes = (x0: number, x1: number, y: number, count: number, h: number, color: string) => {
    let s = '';
    for (let i = 0; i < count; i++) {
      const x = x0 + ((x1 - x0) * i) / (count - 1);
      const hh = h * (0.7 + ((i * 7) % 5) * 0.09);
      s += `<path d="M${n1(x - hh * 0.3)},${y} L${n1(x)},${n1(y - hh)} L${n1(x + hh * 0.3)},${y} Z" fill="${color}"/>`;
    }
    return s;
  };
  return (
    silhouettes(560, 640, 200, 7, 22, '#5d4c74') +
    poly('380,262 420,220 470,196 560,190 640,196 720,214 790,236 840,256 760,270 600,276 530,292 470,292', '#7a6c66') +
    poly('440,206 520,194 620,198 700,214 620,210 520,206', '#a58e58') +
    poly('560,226 640,216 730,226 800,246 700,238 620,232', '#96805c') +
    poly('500,246 600,238 720,250 800,262 640,268 520,262', '#625971') +
    silhouettes(730, 800, 252, 8, 24, '#4a4868') + silhouettes(790, 850, 256, 6, 16, '#4a4868') +
    poly('724,252 800,247 860,256 880,262 724,264', '#4f4a6c')
  );
}

function stormFront(): string {
  const rain = Array.from({ length: 34 }, (_, i) => {
    const x = 1130 + ((i * 53) % 330);
    const y = 110 + ((i * 37) % 170);
    return `M${x},${y} l-11,38`;
  }).join(' ');
  const bolt = 'M1371,96 L1349,141 L1382,137 L1352,181 L1319,178 L1300,196 L1282,194 L1263,244';
  return (
    poly('1092,0 1460,0 1460,340 800,340 828,232 884,190 950,152 992,104 1034,66', `url(#${ID}-storm)`) +
    // Warm billows along the cloud's leading edge.
    [[1094, 14, 40], [1056, 56, 38], [1020, 100, 36], [984, 142, 32], [928, 176, 30], [876, 212, 26], [1140, 30, 50], [1076, 110, 46], [1020, 170, 40]]
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.25}" ry="${r}" fill="#8f5a7e"/>`).join('') +
    clump(1160, 30, 300, 70, 9, ['#995c7a', '#92598f', '#8a5486'], 11) +
    clump(1150, 130, 220, 100, 9, ['#6a4a74', '#5d446d', '#644870'], 12) +
    clump(1390, 24, 160, 70, 7, ['#5f436f', '#553c66'], 13) +
    // The lilac cloud the lightning drops from.
    clump(1322, 104, 150, 44, 9, ['#815fab', '#7656a0', '#8a68b4'], 14) +
    '<path d="M1240,126 C1262,98 1300,106 1318,92 C1346,74 1384,78 1400,100 C1390,122 1340,138 1240,126 Z" fill="#8a66b6"/>' +
    '<ellipse cx="1440" cy="112" rx="44" ry="52" fill="#4b3950"/>' +
    clump(1250, 180, 420, 90, 10, ['#54446f', '#4c4672'], 15) +
    stroke(rain, '#9a8fd0', 2, 'opacity="0.5"') +
    stroke(bolt, '#b98cff', 15, 'opacity="0.75" filter="url(#glow-wide)"') +
    stroke(bolt, '#ffffff', 7) +
    stroke('M1282,194 L1241,215', '#f2e6ff', 3.6) +
    swoosh(1191, 202, 1252, 182, -8, 7, '#e8dcff') + swoosh(1030, 122, 1180, 116, -22, 8, '#dfeaff') +
    swoosh(1034, 142, 1054, 104, -9, 6, '#dfeaff')
  );
}

interface CragTones { lit: string; dark: string; rim?: string }

// A pointed sea stack lit from the left.
function crag(x0: number, x1: number, baseY: number, apexX: number, apexY: number, tones: CragTones): string {
  const h = baseY - apexY;
  const l = apexX - x0;
  const r = x1 - apexX;
  const p0: Pt = [x0, baseY];
  const p1: Pt = [x0 + l * 0.3, baseY - h * 0.45];
  const p2: Pt = [apexX - l * 0.25, apexY + h * 0.12];
  const p3: Pt = [apexX, apexY];
  const outline: Pt[] = [p0, p1, p2, p3, [apexX + r * 0.45, apexY + h * 0.3], [x1 - r * 0.15, baseY - h * 0.3], [x1, baseY]];
  const litFace: Pt[] = [p0, p1, p2, p3, [apexX + r * 0.1, apexY + h * 0.5], [x0 + l * 0.75, baseY]];
  let s = polyPts(outline, tones.dark) + polyPts(litFace, tones.lit);
  if (tones.rim) {
    const w = Math.max(6, l * 0.16);
    s += polyPts([p0, p1, p2, p3, [p3[0] - w * 0.2, p3[1] + h * 0.14], [p2[0] + w * 0.7, p2[1] + h * 0.1], [p1[0] + w, p1[1] + h * 0.06], [p0[0] + w * 1.2, baseY]], tones.rim);
  }
  return s;
}

// A flat-topped block with a sunlit top face.
function block(xL: number, xR: number, topY: number, baseY: number, tones = ROCK): string {
  const w = xR - xL;
  const th = (baseY - topY) * 0.16;
  const a: Pt = [xL, topY + th];
  const b: Pt = [xL + w * 0.15, topY + th * 1.5];
  const c: Pt = [xR - w * 0.3, topY + th * 1.35];
  const d: Pt = [xR, topY + th * 0.6];
  return (
    polyPts([a, b, c, [xR - w * 0.25, baseY], [xL - w * 0.03, baseY]], tones.face) +
    polyPts([c, d, [xR + w * 0.04, baseY], [xR - w * 0.25, baseY]], tones.dark) +
    polyPts([a, [xL + w * 0.18, topY], [xR - w * 0.22, topY - th * 0.1], d, c, b], tones.top)
  );
}

// A bank of breaking foam: billows along a line with spray thrown above it.
function foamBank(pts: Array<[number, number, number]>, seed: number): string {
  const r = rng(seed);
  let shade = '';
  let white = '';
  let spray = '';
  for (let i = 0; i < pts.length; i++) {
    const [x, y, rad] = pts[i];
    shade += `<circle cx="${n1(x + rad * 0.15)}" cy="${n1(y + rad * 0.45)}" r="${n1(rad)}" fill="#a9dcea"/>`;
    white += `<circle cx="${x}" cy="${y}" r="${rad}" fill="#ffffff"/>`;
    const next = pts[i + 1];
    if (next) {
      const mx = (x + next[0]) / 2;
      const my = (y + next[1]) / 2;
      const mr = (rad + next[2]) / 2;
      shade += `<circle cx="${n1(mx + 2)}" cy="${n1(my + mr * 0.5)}" r="${n1(mr * 0.9)}" fill="#a9dcea"/>`;
      white += `<circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr * 0.85)}" fill="#ffffff"/>`;
    }
    if (i % 2 === 0) {
      spray += `<circle cx="${n1(x + (r() - 0.5) * rad * 2.4)}" cy="${n1(y - rad * (1.3 + r()))}" r="${n1(1.6 + r() * 2.4)}" fill="#ffffff"/>`;
    }
  }
  return shade + white + spray;
}

function sea(): string {
  const r = rng(77);
  let glints = '';
  for (let i = 0; i < 46; i++) {
    const x = 560 + r() * 880;
    const y = 280 + r() * 580;
    const len = 30 + r() * 70;
    glints += swoosh(x, y, x + len, y + (r() - 0.5) * 14, -(3 + r() * 6), 3 + r() * 3, i % 4 ? SEA.streak : '#1b7690', `opacity="${i % 4 ? 0.5 : 0.65}"`);
  }
  const whiteCaps: Array<[number, number, number, number, number, number]> = [
    [548, 302, 700, 288, -8, 6], [600, 322, 770, 318, -7, 5], [540, 276, 650, 268, -5, 4], [690, 348, 800, 352, -8, 6],
    [790, 312, 900, 300, -8, 6], [826, 346, 960, 336, -9, 6], [620, 372, 720, 380, -6, 5], [730, 392, 840, 402, -7, 5],
    [953, 462, 1016, 466, -6, 6], [1013, 478, 1178, 492, -16, 11], [1065, 534, 1120, 540, -5, 5], [1139, 556, 1290, 574, -16, 10],
    [1100, 436, 1214, 412, -8, 8], [1102, 484, 1196, 506, -12, 9], [1150, 550, 1300, 566, 10, 7], [1100, 610, 1140, 628, -6, 6],
    [1325, 688, 1446, 700, -10, 8], [1370, 716, 1450, 724, -6, 6], [1300, 742, 1400, 760, -8, 7], [1400, 780, 1456, 788, -5, 5],
    [1290, 610, 1400, 596, -10, 7], [1240, 520, 1300, 540, 8, 6],
    [880, 430, 990, 440, -8, 6], [1000, 600, 1090, 624, -9, 7], [1040, 650, 1150, 668, -10, 7], [1080, 700, 1180, 724, -9, 6],
    [1120, 760, 1200, 776, -7, 6], [1210, 690, 1290, 700, -7, 6], [1140, 800, 1230, 820, -8, 6], [960, 560, 1040, 580, -7, 6],
    [1228, 470, 1330, 484, -9, 7], [1190, 600, 1270, 620, -8, 6], [850, 392, 940, 396, -6, 5], [1290, 836, 1380, 850, -7, 6],
  ];
  return (
    `<rect x="520" y="246" width="940" height="634" fill="url(#${ID}-sea)"/>` +
    `<rect x="700" y="246" width="760" height="234" fill="url(#${ID}-seadark)"/>` +
    poly('520,262 640,256 760,270 800,300 760,330 640,340 560,320', '#6ccbd6', 'opacity="0.6" filter="url(#blur-soft)"') +
    // Dark swells rolling in on the right.
    swoosh(1120, 470, 1460, 420, -30, 46, SEA.deep, 'opacity="0.8"') +
    swoosh(1150, 610, 1460, 560, -26, 44, SEA.deep, 'opacity="0.8"') +
    swoosh(1190, 760, 1460, 720, -22, 40, SEA.deep, 'opacity="0.8"') +
    swoosh(900, 420, 1160, 440, -18, 28, '#2f86a6', 'opacity="0.8"') +
    glints +
    whiteCaps.map(([x0, y0, x1, y1, bend, thick]) => swoosh(x0, y0, x1, y1, bend, thick, '#ffffff', 'opacity="0.95"')).join('') +
    // Sea stacks out in the bay.
    crag(600, 644, 331, 628, 312, { lit: '#8a7078', dark: '#55596f' }) +
    crag(626, 684, 331, 660, 292, { lit: '#947274', dark: '#4f5a70' }) +
    crag(664, 724, 331, 697, 264, { lit: '#947274', dark: '#4a5c71' }) +
    swoosh(590, 333, 734, 333, 5, 7, '#e8fbff') +
    crag(730, 788, 361, 760, 305, { lit: '#7d6c80', dark: '#455e75' }) +
    swoosh(722, 362, 796, 362, 5, 6, '#e8fbff')
  );
}

function stormCoast(): string {
  const tall = { lit: ROCK.lit, dark: '#665a72', rim: '#e6906b' };
  return (
    // The great breaker: a curl of foam, then spray thrown up behind the tall stack.
    swoosh(1076, 446, 1350, 410, -30, 40, SEA.deep) +
    polyPts([[1076, 434], [1160, 429], [1200, 414], [1240, 390], [1266, 372], [1290, 370], [1306, 392], [1330, 398], [1346, 372], [1372, 338], [1400, 328], [1430, 346], [1460, 356], [1460, 380], [1340, 418], [1280, 416], [1240, 416], [1200, 430], [1160, 436]], '#ffffff') +
    foamBank([[1240, 394, 7], [1262, 378, 9], [1286, 375, 9], [1350, 364, 10], [1372, 343, 12], [1400, 335, 12], [1428, 350, 10], [1452, 358, 9]], 5) +
    swoosh(1210, 426, 1336, 414, 6, 8, '#a9dcea') +
    poly('1327,510 1336,440 1350,384 1372,362 1392,351 1410,372 1430,382 1460,374 1460,520', '#4f5868') +
    poly('1327,510 1336,440 1350,384 1372,362 1392,351 1390,400 1374,452 1364,510', ROCK.lit) +
    poly('1327,510 1336,440 1350,384 1372,362 1392,351 1380,372 1360,392 1348,444 1342,510', '#e6906b') +
    poly('1404,520 1412,432 1440,410 1460,406 1460,520', '#495568') +
    stroke('M1412,432 L1440,410 L1460,406', '#e6906b', 5) +
    crag(1234, 1292, 510, 1268, 457, { lit: '#a07478', dark: ROCK.dark, rim: '#e6906b' }) +
    crag(1294, 1342, 512, 1320, 449, { lit: '#8d6c78', dark: ROCK.dark, rim: '#e6906b' }) +
    foamBank([[1330, 508, 6], [1344, 498, 9], [1362, 492, 11], [1380, 496, 10], [1400, 503, 8], [1420, 510, 7]], 6) +
    swoosh(1210, 513, 1440, 517, 6, 7, '#e0f6fb') +
    crag(1386, 1486, 648, 1440, 530, tall) +
    // The second breaker, curling toward the shore.
    polyPts([[1226, 634], [1250, 646], [1290, 668], [1312, 626], [1340, 608], [1400, 612], [1440, 644], [1460, 660], [1440, 662], [1400, 642], [1350, 636], [1322, 668], [1290, 680], [1244, 654]], '#ffffff') +
    foamBank([[1232, 632, 6], [1250, 642, 8], [1272, 656, 9], [1292, 660, 10], [1308, 638, 9], [1320, 615, 9], [1342, 608, 11], [1366, 611, 12], [1392, 615, 12], [1416, 629, 11], [1438, 646, 10]], 7) +
        '<path d="M1290,584 C1300,570 1322,570 1326,586 C1318,580 1304,582 1296,594 Z" fill="#ffffff"/>' +
    block(1102, 1222, 578, 690) +
    crag(1186, 1290, 702, 1246, 636, { lit: ROCK.face, dark: ROCK.dark, rim: ROCK.top }) +
    foamBank([[1178, 702, 5], [1196, 706, 6], [1220, 708, 6], [1250, 708, 6], [1280, 706, 6], [1296, 702, 5]], 8) +
    swoosh(1160, 712, 1306, 712, 5, 6, '#dff5fa')
  );
}

// The rocks at the foot of the scene, in front of the shore pines.
function shoreRocks(): string {
  return (
    block(1196, 1300, 738, 834) +
    polyPts([[1268, 846], [1300, 834], [1340, 808], [1400, 792], [1460, 800], [1460, 880], [1262, 880]], '#785f69') +
    polyPts([[1268, 846], [1300, 834], [1340, 808], [1350, 880], [1262, 880]], '#9b726d') +
    polyPts([[1268, 846], [1290, 812], [1320, 788], [1360, 773], [1400, 767], [1440, 772], [1460, 780], [1460, 800], [1400, 792], [1340, 808], [1300, 834]], ROCK.top)
  );
}

// A terrace step: a lit grass lip over a rock face that ends in a shaded corner on the right.
function step(xL: number, xR: number, y: number, h: number): string {
  const xm = (xL + xR) / 2;
  const sag = 8;
  return (
    `<path d="M${xL - 26},${y + 2} Q${xm},${y - 22} ${xR},${y - 3} Q${xm},${y + sag} ${xL},${y} Z" fill="${GRASS.lit}"/>` +
    `<path d="M${xL},${y} Q${xm},${y + sag} ${xR},${y - 3} L${xR + 7},${y + h * 0.5} L${xR - 5},${y + h} Q${xm},${y + h + sag} ${xL - 8},${y + h * 0.8} Z" fill="${CLIFF.face}"/>` +
    `<path d="M${xR},${y - 3} L${xR + 7},${y + h * 0.5} L${xR - 5},${y + h} L${xR - 22},${y + h + 2} L${xR - 16},${y + 1} Z" fill="${CLIFF.dark}"/>` +
    stroke(`M${xL},${y} Q${xm},${y + sag} ${xR},${y - 3}`, CLIFF.lit, 3)
  );
}

function land(): string {
  return (
    // Dark woods behind the birches.
    poly('0,262 120,256 250,262 330,280 330,346 0,346', '#4e5f2d') +
    // The meadow, from the ridge down to the cliff edge above the sea.
    poly('0,330 200,300 300,268 420,264 506,264 540,280 566,302 576,330 582,354 625,366 680,380 712,392 740,414 756,430 800,442 842,453 893,466 953,492 1013,552 1117,581 1147,686 1206,738 1281,812 1292,880 0,880', GRASS.mid) +
    poly('260,282 340,266 430,266 520,276 560,310 600,360 520,352 420,330 320,312', '#7b8427') +
    poly('250,264 300,246 380,250 430,268 400,292 300,294 240,286', '#a39429') +
    poly('170,348 196,298 300,296 338,302 338,374 190,378', '#4e5f2d') +
    poly('336,378 420,372 470,392 482,420 440,432 380,426 338,410', '#5a6a2a') +
    poly('600,404 700,412 760,432 842,455 893,468 953,494 900,500 800,480 700,452 620,430', GRASS.shade) +
    poly('760,520 860,500 953,494 1013,552 1040,600 1000,660 900,680 820,640 800,580', '#858226') +
    // Sunlit plateaus.
    poly('0,410 140,402 250,406 330,424 420,438 500,440 560,430 520,462 300,468 120,474 0,476', GRASS.lit, 'opacity="0.85"') +
    poly('0,480 180,468 300,470 240,500 120,520 0,520', '#aaa22c') +
    // Brown cliff where the meadow drops to the water.
    poly('520,340 566,330 582,354 625,366 680,380 712,392 716,412 690,416 640,408 590,396 540,372', CLIFF.face) +
    poly('680,380 712,392 716,412 690,416', CLIFF.dark) +
    stroke('M520,340 L566,330 L582,354 L625,366 L680,380 L712,392', CLIFF.lit, 3) +
    poly('430,336 520,326 566,330 520,342 470,348', GRASS.lit) +
    step(322, 424, 290, 26) + step(300, 458, 328, 30) + step(417, 536, 368, 22) + step(476, 622, 382, 34) +
    step(250, 372, 462, 40) + step(226, 326, 506, 40) + step(214, 322, 550, 44) +
    // Darker grass toward the foreground, with slanting lit strokes below the pines.
    poly('300,880 420,780 620,770 820,760 960,700 1100,690 1147,686 1206,738 1281,812 1292,880', GRASS.shade) +
    poly('700,880 860,790 1000,730 1147,700 1206,738 1281,812 1292,880', GRASS.dark) +
    poly('940,640 1010,650 1090,760 1040,770', '#7f8a2a', 'opacity="0.8"') +
    poly('900,660 940,664 1010,780 960,790', '#7f8a2a', 'opacity="0.6"') +
    poly('760,880 800,840 830,880', GRASS.deep) + poly('830,880 880,830 930,880', GRASS.deep) +
    poly('960,741 990,728 1030,736 1044,762 1034,780 970,780', '#7e6c80') +
    poly('960,741 990,728 1030,736 1020,750 978,752', '#b78a84')
  );
}

// A conifer of drooping boughs; `lit` paints the sunward left sweep of every tier.
function fir(x: number, baseY: number, h: number, w: number, dark: string, lit?: string): string {
  const TIERS = 5;
  const apexY = baseY - h;
  let s = `<rect x="${n1(x - w * 0.04)}" y="${n1(baseY - h * 0.16)}" width="${n1(w * 0.08)}" height="${n1(h * 0.16)}" fill="#4a3324"/>`;
  for (let i = TIERS - 1; i >= 0; i--) {
    const yT = apexY + (h * 0.84 * i) / TIERS - (i ? h * 0.05 : 0);
    const yB = apexY + (h * 0.88 * (i + 1)) / TIERS;
    const hw = (w / 2) * ((i + 1.3) / (TIERS + 0.3));
    const th = yB - yT;
    const left = `Q${n1(x - hw * 0.3)},${n1(yB - th * 0.3)} ${n1(x - hw)},${n1(yB)} Q${n1(x - hw * 0.5)},${n1(yB + th * 0.1)} ${n1(x - hw * 0.15)},${n1(yB - th * 0.12)}`;
    s +=
      `<path d="M${n1(x)},${n1(yT)} ${left} L${n1(x)},${n1(yB + th * 0.08)} L${n1(x + hw * 0.15)},${n1(yB - th * 0.12)} ` +
      `Q${n1(x + hw * 0.5)},${n1(yB + th * 0.1)} ${n1(x + hw)},${n1(yB)} Q${n1(x + hw * 0.3)},${n1(yB - th * 0.3)} ${n1(x)},${n1(yT)} Z" fill="${dark}"/>`;
    if (lit) {
      s += `<path d="M${n1(x)},${n1(yT)} ${left} Q${n1(x - hw * 0.2)},${n1(yB - th * 0.55)} ${n1(x)},${n1(yT)} Z" fill="${lit}"/>`;
    }
  }
  return s;
}

function ridgePines(): string {
  const dark = '#2f4d2c';
  const list: Array<[number, number, number, number]> = [
    [242, 244, 70, 60], [272, 248, 62, 56], [309, 248, 76, 66], [350, 252, 84, 72], [405, 296, 124, 90],
    [458, 332, 82, 62], [495, 342, 106, 74], [551, 352, 58, 44],
  ];
  return poly('226,250 250,222 300,206 360,204 424,222 440,262 330,252', '#34502c') + list.map(([x, y, h, w]) => fir(x, y, h, w, dark, '#44642f')).join('');
}

function coastPines(): string {
  const dark = '#2c4a28';
  const lit = '#8f9a2c';
  return (
    fir(987, 652, 158, 104, dark, lit) + fir(1062, 674, 166, 118, '#2a4927', lit) +
    fir(1095, 900, 250, 196, dark, lit) + fir(1176, 900, 194, 156, '#2a4927', lit)
  );
}

// A lobed cluster of birch leaves.
function leafCluster(cx: number, cy: number, r: number, seed: number): string {
  const rr = rng(seed);
  let under = '';
  let top = '';
  const LOBES = 7;
  for (let i = 0; i < LOBES; i++) {
    const a = (i / LOBES) * Math.PI * 2 + rr();
    const x = cx + Math.cos(a) * r * 0.58;
    const y = cy + Math.sin(a) * r * 0.5;
    const lr = r * (0.4 + rr() * 0.14);
    under += `<circle cx="${n1(x + r * 0.06)}" cy="${n1(y + r * 0.2)}" r="${n1(lr)}" fill="${LEAF.deep}"/>`;
    top += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(lr)}" fill="${LEAF.mid}"/>`;
  }
  return (
    under + top + `<circle cx="${cx}" cy="${cy}" r="${n1(r * 0.6)}" fill="${LEAF.mid}"/>` +
    `<ellipse cx="${n1(cx - r * 0.2)}" cy="${n1(cy - r * 0.34)}" rx="${n1(r * 0.42)}" ry="${n1(r * 0.24)}" fill="${LEAF.light}" opacity="0.7"/>`
  );
}

// A birch trunk from (x0, y0) at the foot to (x1, y1) at the top: cream bark, a peach shaded side
// and small dark lens-shaped marks at alternating edges.
function birchTrunk(x0: number, y0: number, w0: number, x1: number, y1: number, w1: number, seed: number): string {
  const r = rng(seed);
  const at = (u: number): [number, number] => [x0 + (x1 - x0) * u, w0 + (w1 - w0) * u];
  let marks = '';
  const count = Math.round((y0 - y1) / 34);
  for (let i = 1; i < count; i++) {
    const u = (i + (r() - 0.5) * 0.5) / count;
    const [cx, w] = at(u);
    const y = y0 + (y1 - y0) * u;
    const side = i % 2 ? -1 : 1;
    const len = w * (0.28 + r() * 0.2);
    const ex = cx + (side * w) / 2;
    marks += `<path d="M${n1(ex)},${n1(y - 2.5)} Q${n1(ex - side * len * 0.6)},${n1(y - 3.5)} ${n1(ex - side * len)},${n1(y)} Q${n1(ex - side * len * 0.6)},${n1(y + 3)} ${n1(ex)},${n1(y + 3)} Z" fill="#5c4a52"/>`;
  }
  return (
    polyPts([[x0 - w0 / 2, y0], [x1 - w1 / 2, y1], [x1 + w1 / 2, y1], [x0 + w0 / 2, y0]], '#f9f4da') +
    polyPts([[x0 + w0 * 0.12, y0], [x1 + w1 * 0.12, y1], [x1 + w1 / 2, y1], [x0 + w0 / 2, y0]], '#fbcdb0') +
    marks
  );
}

function birchGrove(): string {
  const branch = '#5a3a36';
  const clusters: Array<[number, number, number]> = [
    [20, 84, 44], [63, 115, 46], [150, 92, 40], [212, 82, 44], [288, 96, 36], [352, 100, 34],
    [286, 150, 26], [236, 150, 34], [179, 214, 36], [228, 262, 30], [14, 166, 40], [8, 262, 34], [96, 204, 30],
  ];
  return (
    // Deep orange leaf mass behind everything.
    [[60, 40, 100], [200, 44, 90], [330, 60, 60], [30, 180, 70], [180, 210, 50], [20, 280, 46]]
      .map(([x, y, rad]) => `<ellipse cx="${x}" cy="${y}" rx="${rad}" ry="${rad * 0.72}" fill="${LEAF.deep}"/>`).join('') +
    poly('0,300 40,296 60,330 56,348 0,350', '#3f5a2a') +
    stroke('M138,150 C180,120 230,100 284,86 M176,124 C200,128 230,132 262,150 M44,230 C30,210 18,190 6,172 M52,280 C80,250 100,236 128,226', branch, 4) +
    stroke('M262,196 C276,170 288,146 300,118 M180,160 C196,140 214,128 236,118 M120,250 C150,236 170,228 196,214 M214,330 C230,318 244,312 262,304', branch, 3) +
    birchTrunk(56, 500, 28, 46, 140, 22, 3) + birchTrunk(98, 596, 36, 132, 84, 22, 4) +
    birchTrunk(175, 360, 20, 180, 136, 13, 5) + birchTrunk(212, 368, 20, 263, 184, 12, 6) +
    clusters.map(([x, y, rad], i) => leafCluster(x, y, rad, 30 + i)).join('') +
    leafCluster(120, 20, 50, 61) + leafCluster(260, 14, 46, 62) + leafCluster(370, 34, 34, 63) +
    // Dark roots and undergrowth at the foot of the two near trunks.
    poly('82,596 86,556 98,538 112,556 116,596', '#6d5a66') + 
    poly('0,462 30,456 52,466 78,472 80,520 66,548 40,566 0,560', '#405322')
  );
}

// One deer facing right with its hooves on (x, y). `pose` lowers the head to graze.
function deer(x: number, y: number, s: number, pose: 'stag' | 'graze' | 'fawn'): string {
  const coat = '#b8702a';
  const legs = '#84501f';
  const cream = '#f6e2b0';
  const body =
    stroke('M-22,-22 L-25,0 M-14,-20 L-12,0 M12,-20 L9,0 M20,-22 L22,0', legs, 4) +
    `<path d="M-30,-40 C-22,-52 14,-52 26,-46 C32,-36 28,-24 18,-22 C2,-17 -18,-18 -26,-24 C-31,-28 -32,-35 -30,-40 Z" fill="${coat}"/>` +
    `<path d="M-24,-25 C-10,-18 10,-18 20,-23 C8,-22 -10,-22 -24,-25 Z" fill="${cream}"/>` +
    `<path d="M-30,-40 l-6,4 l5,3 Z" fill="${cream}"/>`;
  const upHead =
    `<path d="M16,-46 L30,-70 L40,-64 L30,-36 Z" fill="${coat}"/>` +
    `<path d="M28,-72 C34,-76 42,-74 48,-66 L50,-62 L40,-60 C34,-62 30,-66 28,-72 Z" fill="${coat}"/>` +
    `<path d="M29,-72 L21,-80 L32,-75 Z" fill="${coat}"/><circle cx="49" cy="-63" r="1.8" fill="#3a2418"/>`;
  if (pose === 'graze') {
    return (
      `<g transform="translate(${x} ${y}) scale(${s})">${body}` +
      `<path d="M16,-46 L28,-42 L44,-12 L36,-8 Z" fill="${coat}"/>` +
      `<path d="M36,-14 C42,-16 48,-10 48,-3 L44,0 L38,-4 Z" fill="${coat}"/>` +
      `<path d="M38,-14 L32,-22 L42,-17 Z" fill="${coat}"/>` +
      [[-18, -44], [-8, -46], [2, -45], [12, -43], [-12, -38], [0, -39]].map(([dx, dy]) => `<circle cx="${dx}" cy="${dy}" r="1.6" fill="${cream}"/>`).join('') +
      '</g>'
    );
  }
  const antlers = pose === 'stag'
    ? stroke('M32,-74 C28,-86 20,-92 10,-98 M24,-88 L22,-100 M28,-82 L32,-96 M17,-94 L10,-90', cream, 2.8) +
      stroke('M38,-74 C42,-86 50,-92 58,-100 M46,-88 L43,-100 M50,-93 L58,-90 M42,-80 L50,-80', cream, 2.8)
    : '';
  return `<g transform="translate(${x} ${y}) scale(${s})">${body}${upHead}${antlers}</g>`;
}

function boulders(): string {
  const rim = (pts: string) => stroke(`M${pts}`, BOULDER.rim, 4);
  return (
    // Far boulder.
    poly('0,627 90,634 160,628 174,654 80,676 0,700', BOULDER.face) +
    poly('0,650 60,640 80,676 0,700', BOULDER.dark) +
    poly('0,597 45,590 138,606 160,628 90,634 0,627', BOULDER.top) + rim('45,590 138,606 160,628') +
    // Middle boulder with its grassy shelf.
    poly('0,792 138,752 150,880 0,880', '#4d4349') +
    poly('0,777 126,742 138,752 0,794', '#ad7f7c') +
    poly('126,742 175,720 195,700 257,701 281,761 260,783 160,817 138,809', '#755c62') +
    poly('126,742 175,720 186,772 160,817 138,809', '#4b4146') +
    poly('232,701 257,701 281,761 260,783', '#9a706a') +
    poly('74,698 175,655 232,672 257,701 195,700 82,703', BOULDER.top) + rim('175,655 232,672 257,701') +
    poly('0,727 82,703 195,700 175,720 126,742 0,777', '#887d21') +
    poly('60,726 120,712 170,708 150,722 100,730', '#9a8f26') +
    // Near boulder.
    poly('138,809 160,817 316,828 327,880 130,880', '#574b54') +
    poly('316,828 380,783 405,850 402,880 327,880', '#7b5f62') +
    poly('153,817 275,760 357,768 380,783 316,828', BOULDER.top) + rim('275,760 357,768 380,783 405,850') +
    poly('196,790 232,784 262,788 250,796 222,800', '#8a8a2c')
  );
}

function lupine(x: number, y: number, h: number): string {
  let s = stroke(`M${x},${y} V${n1(y - h * 0.5)}`, '#4f7a2c', 2.4);
  const ROWS = 7;
  for (let i = 0; i < ROWS; i++) {
    const u = i / (ROWS - 1);
    const cy = y - h * 0.4 - h * 0.6 * u;
    const w = 6.5 * (1 - u * 0.65);
    s += `<ellipse cx="${n1(x - w * 0.5)}" cy="${n1(cy)}" rx="${n1(w * 0.75)}" ry="${n1(h * 0.06)}" fill="#a877d6"/>` +
      `<ellipse cx="${n1(x + w * 0.5)}" cy="${n1(cy - 1.5)}" rx="${n1(w * 0.75)}" ry="${n1(h * 0.06)}" fill="#cfa4ee"/>`;
  }
  return s;
}

function daisy(x: number, y: number, r = 7): string {
  let s = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    s += `<circle cx="${n1(x + Math.cos(a) * r * 0.62)}" cy="${n1(y + Math.sin(a) * r * 0.62)}" r="${n1(r * 0.48)}" fill="#fffbea"/>`;
  }
  return s + `<circle cx="${x}" cy="${y}" r="${n1(r * 0.36)}" fill="#f2b62a"/>`;
}

function leafTuft(x: number, y: number, s: number, color = '#4f7a2c'): string {
  return `<path d="M${x},${y} l${-8 * s},${-14 * s} l${5 * s},${8 * s} l${1 * s},${-16 * s} l${4 * s},${15 * s} l${6 * s},${-10 * s} l${-3 * s},${17 * s} Z" fill="${color}"/>`;
}

function wildflowers(): string {
  const lupines: Array<[number, number, number]> = [
    [18, 540, 44], [34, 528, 54], [52, 544, 42], [60, 520, 40],
    [176, 632, 40], [192, 616, 50], [208, 630, 42], [218, 612, 38],
    [276, 716, 50], [294, 704, 60], [310, 720, 50], [330, 706, 56], [342, 724, 44],
    [406, 780, 48], [422, 766, 56], [440, 782, 48], [456, 770, 44],
    [944, 642, 26], [956, 636, 30], [968, 644, 24], [934, 764, 28], [948, 756, 34], [962, 766, 26],
    [884, 496, 14], [896, 494, 16], [936, 524, 14], [948, 522, 16],
  ];
  const daisies: Array<[number, number]> = [
    [14, 560], [40, 574], [66, 566], [26, 590],
    [216, 640], [240, 654], [226, 668],
    [356, 716], [382, 742], [364, 754],
    [418, 800], [436, 824], [460, 836], [482, 800], [420, 842],
  ];
  const yellowBush = [[150, 556, 22], [184, 544, 24], [222, 556, 22], [168, 580, 22], [206, 586, 24], [240, 600, 18], [136, 580, 16]];
  const tufts: Array<[number, number, number]> = [
    [30, 560, 1.4], [200, 650, 1.3], [300, 740, 1.5], [340, 742, 1.3], [430, 808, 1.5], [470, 820, 1.2], [950, 650, 0.8], [946, 774, 0.9],
  ];
  return (
    poly('120,560 150,530 250,540 268,600 240,628 150,620', '#4f6529') +
    yellowBush.map(([x, y, rad]) => `<circle cx="${x + 3}" cy="${y + 8}" r="${rad}" fill="#e0a41c"/>`).join('') +
    yellowBush.map(([x, y, rad]) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="#fdcd27"/>`).join('') +
    tufts.map(([x, y, s]) => leafTuft(x, y, s)).join('') +
    lupines.map(([x, y, h]) => lupine(x, y, h)).join('') +
    daisies.map(([x, y]) => daisy(x, y)).join('') +
    leafTuft(920, 780, 1.1, '#d8b030') + leafTuft(500, 850, 1.2, '#d8b030') + leafTuft(520, 836, 1, '#e8c030') +
    [[494, 842], [512, 826], [530, 846]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffe066"/>`).join('')
  );
}

const RUNE_GLYPHS = [
  'M0,0 V14 M0,0 H8 V7 H0', 'M0,0 H8 V14 H0 Z M0,7 H8', 'M0,0 V14 M8,0 V14 M0,7 H8', 'M0,14 V0 H8 M0,7 H6',
  'M0,0 H8 M4,0 V14 M0,14 H8', 'M0,0 V14 H8 V0', 'M8,0 H0 V14 H8 M0,7 H6', 'M0,14 L4,0 L8,14 M2,8 H6',
  'M0,0 H8 V14 M0,7 H8 M0,14 V7', 'M0,0 H8 L0,14 H8',
];

// A faceted gem pointing along `deg` from its base at (x, y).
function crystal(x: number, y: number, len: number, wid: number, deg: number): string {
  const b = len * 0.38;
  return (
    `<g transform="translate(${x} ${y}) rotate(${deg})">` +
    `<path d="M0,0 L${n1(b)},${n1(-wid / 2)} L${len},0 L${n1(b)},${n1(wid / 2)} Z" fill="#ffc233" fill-opacity="0.95" stroke="${GOLD_PALE}" stroke-width="2.4" stroke-linejoin="round"/>` +
    stroke(`M0,0 L${len},0 M${n1(b)},${n1(-wid / 2)} L${n1(b * 1.25)},0 L${n1(b)},${n1(wid / 2)}`, '#fffbe0', 1.6) +
    '</g>'
  );
}

function pillar(x: number, yTop: number, yBottom: number, w: number, tone: 'teal' | 'gold'): string {
  return (
    `<rect x="${n1(x - w / 2)}" y="${yTop}" width="${w}" height="${yBottom - yTop}" fill="url(#${ID}-pillar-${tone})"/>` +
    `<rect x="${n1(x - w * 0.12)}" y="${n1(yTop + (yBottom - yTop) * 0.2)}" width="${n1(w * 0.24)}" height="${n1((yBottom - yTop) * 0.8)}" fill="#ffffff" opacity="0.55"/>`
  );
}

function castingCircle(): string {
  const OUTER = { cx: 636, cy: 588, rx: 256, ry: 124 };
  const MID = { cx: 636, cy: 588, rx: 204, ry: 97 };
  const INNER = { cx: 636, cy: 576, rx: 121, ry: 63 };
  const ring = (e: { cx: number; cy: number; rx: number; ry: number }, k = 1) => `cx="${e.cx}" cy="${e.cy}" rx="${n1(e.rx * k)}" ry="${n1(e.ry * k)}"`;
  const on = (e: { cx: number; cy: number; rx: number; ry: number }, deg: number, k = 1): Pt => {
    const a = (deg * Math.PI) / 180;
    return [e.cx + Math.cos(a) * e.rx * k, e.cy + Math.sin(a) * e.ry * k];
  };
  // Rune glyphs laid along the band between the two outer rings, clear of the four gem markers.
  let glyphs = '';
  let g = 0;
  for (let deg = 0; deg < 360; deg += 8.5) {
    const nearMarker = [0, 86, 180, 266, 360].some((m) => Math.abs(deg - m) < 13);
    if (nearMarker || g % 7 === 5) { g++; continue; }
    const a = (deg * Math.PI) / 180;
    const [px, py] = on(OUTER, deg, 0.9);
    const tangent = (Math.atan2(Math.cos(a) * OUTER.ry, -Math.sin(a) * OUTER.rx) * 180) / Math.PI;
    glyphs += `<path d="${RUNE_GLYPHS[g % RUNE_GLYPHS.length]}" transform="translate(${n1(px)} ${n1(py)}) rotate(${n1(tangent)}) scale(1.15) translate(-4 -7)"/>`;
    g++;
  }
  const spokes = Array.from({ length: 16 }, (_, i) => {
    const [x0, y0] = on(INNER, i * 22.5, 0.2);
    const [x1, y1] = on(MID, i * 22.5, 0.98);
    return `M${n1(x0)},${n1(y0)} L${n1(x1)},${n1(y1)}`;
  }).join(' ');
  const swirl = (a0: number, a1: number, k: number) => {
    const [ex, ey] = on(MID, a1, k);
    return (
      arcBand(MID.cx, MID.cy, MID.rx * k, MID.ry * k, 0, a0, a1, 9, '#c8fff4') +
      `<circle cx="${n1(ex)}" cy="${n1(ey)}" r="5" fill="none" stroke="#c8fff4" stroke-width="2.6"/>`
    );
  };
  const [topX, topY] = on(OUTER, 266, 0.9);
  const [botX, botY] = on(MID, 84);
  const [leftX, leftY] = on(OUTER, 184, 0.9);
  const [rightX, rightY] = on(OUTER, -4, 0.9);
  const node = (x: number, y: number, r: number) =>
    `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="#b88a1c" fill-opacity="0.75" stroke="${GOLD_PALE}" stroke-width="2.6"/>`;
  return (
    `<ellipse cx="640" cy="592" rx="330" ry="170" fill="url(#${ID}-ringglow)"/>` +
    `<ellipse ${ring(MID, 1.02)} fill="url(#${ID}-disc)"/>` +
    `<ellipse ${ring(INNER)} fill="#58e0b4" opacity="0.5"/>` +
    // The caster's shadow on the disc.
    '<path d="M610,608 L660,604 L690,640 L640,676 L596,662 L620,636 Z" fill="#3f6a34" opacity="0.55"/>' +
    stroke(spokes, '#eafff4', 1.4, 'opacity="0.45"') +
    `<ellipse ${ring(INNER, 0.6)} fill="none" stroke="#eafff4" stroke-width="1.6" opacity="0.6"/>` +
    `<ellipse ${ring(MID, 0.8)} fill="none" stroke="${GOLD_PALE}" stroke-width="1.6" opacity="0.7"/>` +
    '<g filter="url(#glow)">' +
    swirl(150, 205, 0.82) + swirl(215, 255, 0.72) + swirl(330, 385, 0.82) + swirl(35, 75, 0.72) + swirl(100, 135, 0.84) + swirl(285, 318, 0.86) +
    '</g>' +
    `<g fill="none" stroke="#ffb52e" filter="url(#glow)">` +
    `<ellipse ${ring(OUTER)} stroke-width="9"/>` +
    `<ellipse ${ring(MID)} stroke-width="5"/>` +
    `<ellipse ${ring(INNER)} stroke-width="6"/>` +
    `<path d="M${n1(on(OUTER, 15, 1.09)[0])},${n1(on(OUTER, 15, 1.09)[1] + 6)} A${n1(OUTER.rx * 1.09)},${n1(OUTER.ry * 1.09)} 0 0 1 ${n1(on(OUTER, 165, 1.09)[0])},${n1(on(OUTER, 165, 1.09)[1] + 6)}" stroke-width="3" opacity="0.8"/>` +
    '</g>' +
    `<g fill="none" stroke="${GOLD_PALE}" stroke-width="1.4"><ellipse ${ring(OUTER)}/><ellipse ${ring(MID)}/><ellipse ${ring(INNER)}/></g>` +
    `<g fill="none" stroke="#ffc93c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)">${glyphs}</g>` +
    '<g filter="url(#glow)">' +
    // Left and right gems with their rune nodes.
    crystal(382, 580, 68, 36, 180) + crystal(888, 574, 52, 32, 0) +
    node(leftX, leftY, 13) + node(rightX, rightY, 13) +
    stroke(`M${n1(leftX - 6)},${n1(leftY)} h12 M${n1(leftX)},${n1(leftY - 6)} v12 M${n1(rightX - 5)},${n1(rightY - 4)} a4,4 0 1 1 5,4 a4,4 0 1 0 5,4`, GOLD_PALE, 2.2) +
    stroke(`M${n1(leftX + 16)},${n1(leftY)} H${MID.cx - MID.rx * 0.82} M${n1(rightX - 16)},${n1(rightY)} H${MID.cx + MID.rx * 0.82}`, GOLD_PALE, 2.2) +
    // Top gem and hourglass node.
    crystal(615, 468, 30, 30, -90) + node(topX, topY, 12) +
    `<path d="M${n1(topX - 5)},${n1(topY - 5)} h10 l-10,10 h10 Z" fill="${GOLD_PALE}"/>` +
    // Bottom crescent node with the great gem below it.
    stroke(`M${n1(botX - 2)},${n1(botY - 46)} V${n1(botY - 24)} M${n1(botX - 8)},${n1(botY - 32)} l6,8 l6,-8`, GOLD_PALE, 2.6) +
    node(botX, botY, 22) +
    `<path d="M${n1(botX + 5)},${n1(botY - 11)} A12,12 0 1 0 ${n1(botX + 11)},${n1(botY + 5)} A9,9 0 1 1 ${n1(botX + 5)},${n1(botY - 11)} Z" fill="#fffbe0"/>` +
    crystal(667, 716, 52, 50, 90) +
    // Lesser gems on the diagonals.
    crystal(432, 676, 34, 24, 150) + crystal(866, 660, 34, 24, 20) + crystal(378, 640, 16, 14, 180) + crystal(552, 488, 14, 12, -110) +
    '</g>' +
    pillar(512, 286, 520, 16, 'teal') + pillar(526, 330, 470, 9, 'teal') + pillar(424, 376, 470, 7, 'gold') +
    pillar(398, 420, 566, 9, 'gold') + pillar(682, 392, 476, 10, 'teal') + pillar(696, 410, 470, 6, 'gold') +
    pillar(748, 610, 806, 16, 'teal') + pillar(762, 640, 770, 8, 'teal') + pillar(906, 436, 640, 9, 'gold') + pillar(918, 500, 620, 5, 'gold') +
    stars([
      [366, 524, 9], [452, 462, 8], [480, 430, 7], [560, 440, 6], [316, 620, 7], [330, 690, 5], [576, 768, 8], [792, 770, 8],
      [876, 716, 6], [904, 630, 6], [868, 506, 7], [800, 474, 6], [840, 460, 5], [404, 734, 5], [726, 754, 5],
    ], '#fff2b0')
  );
}

// The caster, seen from behind and to the left, staff raised toward the storm.
function caster(): string {
  const red = '#c8392b';
  const redDark = '#9a2a24';
  const trim = '#f4b63a';
  return (
    '<ellipse cx="640" cy="614" rx="24" ry="5" fill="#2f5030" opacity="0.6"/>' +
    stroke('M652,610 L676,518', '#5a3a22', 4) +
    `<path d="M676,518 L669,504 L680,488 L691,503 Z" fill="none" stroke="${trim}" stroke-width="3.4" stroke-linejoin="round"/>` +
    `<path d="M680,494 L685,503 L680,512 L675,503 Z" fill="#ffffff" filter="url(#glow-wide)"/>` +
    '<path d="M680,494 L685,503 L680,512 L675,503 Z" fill="#eaffff"/>' +
    // Robe, feet, then the cloak streaming left.
    '<path d="M626,566 L652,558 L658,606 L622,608 Z" fill="#f3e4c6"/>' +
    '<path d="M642,566 L652,558 L658,606 L646,607 Z" fill="#d8c4a4"/>' +
    '<ellipse cx="629" cy="612" rx="8" ry="4" fill="#2a2024"/><ellipse cx="651" cy="611" rx="8" ry="4" fill="#2a2024"/>' +
    `<path d="M630,540 C612,548 592,556 570,566 C580,568 584,572 588,577 C584,582 590,588 598,592 C604,600 612,604 622,606 C632,592 642,572 648,548 Z" fill="${red}"/>` +
    `<path d="M570,566 C580,568 584,572 588,577 C584,582 590,588 598,592 C604,600 612,604 622,606" fill="none" stroke="${trim}" stroke-width="3.2" stroke-linejoin="round"/>` +
    `<path d="M612,560 l3,8 l8,1 l-6,5 l2,8 l-7,-5 l-7,5 l2,-8 l-6,-5 l8,-1 Z" fill="none" stroke="${trim}" stroke-width="2"/>` +
    // Raised arm and hood.
    `<path d="M642,546 L660,536 L666,544 L648,558 Z" fill="${red}"/>` +
    `<circle cx="664" cy="540" r="4.5" fill="#e8b48a"/>` +
    `<path d="M624,540 C622,526 630,516 640,516 C650,516 656,524 654,536 C652,546 644,550 636,550 C630,550 626,546 624,540 Z" fill="${red}"/>` +
    `<path d="M640,516 C650,516 656,524 654,536 C650,532 646,524 640,516 Z" fill="${redDark}"/>`
  );
}

// The spell's energy streaming from the staff head out to the foot of the vortex.
function spellStream(): string {
  // [height at mid-flight, height at the vortex end, color, width]
  const strands: Array<[number, number, string, number]> = [
    [340, 344, '#bff8ff', 3.6], [348, 350, '#ffffff', 2.6], [356, 354, '#7fe8f0', 4.2], [364, 358, '#ffffff', 2.2],
    [372, 362, GOLD, 4], [380, 366, '#f9a04a', 4.6], [388, 370, '#ffe9a0', 2.4], [396, 374, '#f9813a', 4.2],
    [404, 378, GOLD, 3.4], [412, 384, '#f9a04a', 3.6], [420, 390, '#7fe8f0', 3], [428, 396, '#ffffff', 2.4],
  ];
  const s = strands.map(([ym, ye, color, w], i) => {
    const x1 = 1030 + (i % 4) * 8;
    return stroke(`M681,500 C${716 + i * 3},${478 - i} 800,${ym + 58} 900,${ym + 10} C960,${ym - 8} ${x1 - 44},${ye} ${x1},${ye}`, color, w, 'opacity="0.9"');
  }).join('');
  return '<circle cx="681" cy="486" r="30" fill="#c8fff0" opacity="0.55" filter="url(#blur-soft)"/>' + `<g filter="url(#glow)">${s}</g>` + stars([[900, 306, 5], [912, 354, 6], [966, 334, 5], [1000, 356, 6], [1100, 420, 5]], '#ffe27a');
}

// The wind vortex: a tilted spiral of pale ribbons with a burning leading edge, narrowing to a
// funnel that curls down-left into the spell stream.
function stormVortex(): string {
  const TILT = 8;
  const CX = 1068;
  const CY = 284;
  const flame = (rx: number, ry: number, thick: number, color: string) => arcBand(CX, CY, rx, ry, TILT, -64, 74, thick, color);
  const tongues = [[-52, 28], [-32, 36], [-12, 40], [10, 36], [32, 28]].map(([deg, len]) => {
    const a = (deg * Math.PI) / 180;
    const bx = CX + Math.cos(a) * 138;
    const by = CY + Math.sin(a) * 88;
    // Each tongue leans back along the direction of spin.
    const tx = bx + Math.cos(a) * len * 0.6 + Math.sin(a) * len;
    const ty = by + Math.sin(a) * len * 0.4 - Math.cos(a) * len;
    return `<path d="M${n1(bx - 14)},${n1(by + 8)} Q${n1(bx)},${n1(by - 10)} ${n1(tx)},${n1(ty)} Q${n1(bx + 16)},${n1(by)} ${n1(bx + 6)},${n1(by + 22)} Z" fill="#f4603a"/>`;
  }).join('');
  const ribbon = (k: number, a0: number, a1: number, thick: number, color: string) =>
    arcBand(CX + 4 - k * 6, CY - k * 6, 114 * k, 70 * k, TILT, a0, a1, thick, color);
  return (
    '<g filter="url(#glow)">' +
    // Loose wisps flung off the rim.
    swoosh(834, 262, 848, 204, -14, 10, '#dff4ff') +
    swoosh(1206, 346, 1304, 320, 10, 8, '#e8f6ff') + swoosh(1278, 286, 1386, 238, 12, 8, '#e8f6ff') +
    swoosh(1356, 298, 1438, 264, 9, 7, '#dfeaff') + swoosh(1180, 392, 1250, 372, 7, 6, '#e8f6ff') +
    arcBand(1030, 268, 136, 90, TILT, 196, 300, 7, '#9fdcf6', 'opacity="0.8"') +
    // Burning edge.
    flame(136, 88, 40, '#ee4a3a') + tongues + flame(129, 83, 26, '#f9813a') + flame(123, 79, 13, GOLD) +
    // Spiral disc, rim to eye.
    `<ellipse cx="${CX}" cy="${CY}" rx="108" ry="64" fill="#4f4486" opacity="0.8" transform="rotate(${TILT} ${CX} ${CY})"/>` +
    ribbon(1, 150, 380, 10, '#f2fbff') +
    ribbon(0.84, 130, 400, 15, '#b79be8') +
    ribbon(0.68, 170, 410, 10, '#ffffff') +
    ribbon(0.52, 120, 395, 12, '#9c82dc') +
    ribbon(0.38, 150, 420, 8, '#f2ecff') +
    `<ellipse cx="${CX}" cy="${CY + 6}" rx="22" ry="9" fill="#3f357e" transform="rotate(${TILT} ${CX} ${CY + 6})"/>` +
    // Funnel curling away to the lower left.
    '<path d="M1030,300 C1048,316 1100,316 1120,298 C1118,330 1106,358 1088,378 C1072,394 1048,404 1012,402 C1038,390 1050,374 1050,352 C1048,332 1040,314 1030,300 Z" fill="#cfdcf8"/>' +
    '<path d="M1040,314 C1062,326 1098,326 1116,314 C1110,326 1068,336 1046,326 Z" fill="#a48ee0"/>' +
    '<path d="M1050,342 C1068,350 1090,348 1106,336 C1098,352 1066,362 1050,354 Z" fill="#a48ee0"/>' +
    '<path d="M1048,372 C1060,376 1074,374 1088,366 C1076,384 1052,392 1034,392 Z" fill="#b8a4ea"/>' +
    '<path d="M1120,298 C1118,330 1106,358 1088,378 C1100,352 1108,324 1108,304 Z" fill="#ffffff"/>' +
    '</g>' +
    stars([[1118, 176, 9], [946, 252, 5], [1078, 162, 4], [1196, 240, 4], [1330, 346, 5], [890, 284, 4]], '#ffe9a0')
  );
}

export function stormCoastScene(): string {
  return (
    defs() +
    `<g clip-path="url(#${ID}-scene-clip)">` +
    skyAndMountains() + stormFront() + farHeadland() + sea() + stormCoast() + land() +
    ridgePines() + birchGrove() +
    deer(184, 439, 0.92, 'graze') + deer(246, 453, 0.42, 'fawn') + deer(294, 439, 0.98, 'stag') +
    coastPines() +
    shoreRocks() +
    boulders() + wildflowers() +
    castingCircle() + caster() +
    spellStream() + stormVortex() +
    '</g>'
  );
}
