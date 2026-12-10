// The Busiest Scene's spellwork: veils of mana, the great rune circle and its caster, the
// small circles, wards, domes, light pillars and frost marks. Drawing only.
import { UI, rng, caster } from '@runewright/render';
import {
  type P, type Ring, f, brush, lens, arc, veil, spellCircle, beam, ward, dome, snowflake, glint,
} from './busiest-scene-art';

const GOLD = UI.glowGold;
const GOLD_PALE = '#fff3a8';
const TEAL_LIGHT = '#9ff6f0';

const VEILS: Array<[P[], number, Ring[]]> = [
  [[[366, 166], [450, 160], [520, 178], [570, 196], [620, 215], [704, 228]], 36, [[398, 162, 7], [495, 162, 6], [548, 176, 7]]],
  [[[338, 190], [400, 208], [440, 236], [474, 254]], 26, [[392, 212, 5], [428, 230, 6], [462, 258, 5]]],
  [[[690, 410], [790, 394], [870, 346], [950, 300], [1050, 304], [1120, 320]], 48, [[800, 388, 11], [868, 342, 10], [985, 292, 9], [706, 402, 8]]],
  [[[270, 474], [350, 468], [420, 500], [470, 530], [540, 546], [620, 532], [704, 542]], 38, [[345, 466, 7], [388, 490, 10], [425, 492, 6], [520, 543, 6], [640, 537, 7]]],
  [[[50, 598], [120, 610], [180, 658], [240, 700], [330, 716], [400, 746], [432, 792]], 44, [[108, 606, 12], [88, 640, 8], [300, 716, 12], [318, 744, 7]]],
  [[[1380, 474], [1480, 446], [1560, 422], [1640, 440], [1690, 498], [1790, 520], [1870, 470], [1930, 402], [2010, 380]], 52, [[1600, 432, 6], [1780, 492, 11], [1893, 500, 8], [1930, 406, 7], [1890, 412, 5]]],
  [[[570, 916], [650, 902], [760, 906], [850, 880], [940, 838], [1020, 836], [1090, 872], [1170, 906], [1260, 900], [1340, 880], [1430, 888]], 50, [[996, 833, 13], [888, 840, 6], [1050, 888, 9], [1192, 908, 8], [1262, 880, 9], [620, 905, 11], [686, 900, 7], [1090, 910, 7]]],
];
// The veil that drifts over the open water is paler than the rest.
const WATER_VEIL: [P[], number, Ring[]] = [
  [[1040, 606], [1120, 598], [1200, 620], [1300, 690], [1380, 712], [1460, 738], [1520, 790], [1560, 836], [1640, 872]], 50,
  [[1066, 616, 7], [1145, 612, 8], [1335, 712, 7], [1383, 712, 10], [1475, 738, 9], [1565, 835, 10]],
];

export function veils(): string {
  return (
    VEILS.map(([pts, w, rings]) => veil(pts, w, rings)).join('') +
    veil(WATER_VEIL[0], WATER_VEIL[1], WATER_VEIL[2], { color: '#b79df0', opacity: 0.6 })
  );
}

const RUNE_SHAPES = [
  'M-1,-1 V1 M-1,0 H1 V1', 'M-1,1 L0,-1 L1,1 M-0.5,0.2 H0.5', 'M-1,-1 H1 V1 H-1 Z', 'M0,-1 V1 M-1,-0.4 L1,0.4',
  'M-1,-1 L1,0 L-1,1', 'M-1,-1 V1 H1 M1,-1 V0', 'M-1,1 V-1 L1,1 V-1', 'M-1,-1 H1 M0,-1 V1 M-1,1 H1',
];

// A ring of rune glyphs laid flat on the ground along an ellipse.
function runeBand(cx: number, cy: number, rx: number, ry: number, count: number, size: number, seed: number, color: string): string {
  const r = rng(seed);
  const k = ry / rx;
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const shape = RUNE_SHAPES[Math.floor(r() * RUNE_SHAPES.length)];
    s += `<path d="${shape}" transform="translate(${f(cx + Math.cos(a) * rx)} ${f(cy + Math.sin(a) * ry)}) scale(1 ${k.toFixed(2)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)}) scale(${f(size)})" fill="none" stroke="${color}" stroke-width="${f(2.6 / size)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return s;
}

// A faceted crystal marker pointing along (dx, dy) with its tip at (x, y).
function crystal(x: number, y: number, dx: number, dy: number, len: number, half: number): string {
  const p = (along: number, across: number) => `${f(x - dx * along - dy * across)},${f(y - dy * along + dx * across)}`;
  return (
    `<polygon points="${p(0, 0)} ${p(len * 0.62, half)} ${p(len, 0)} ${p(len * 0.62, -half)}" fill="#f6b62c" fill-opacity="0.7" stroke="${GOLD_PALE}" stroke-width="3.4" stroke-linejoin="round"/>` +
    `<polygon points="${p(len * 0.2, 0)} ${p(len * 0.62, half * 0.5)} ${p(len * 0.86, 0)} ${p(len * 0.62, -half * 0.5)}" fill="#ffe680" fill-opacity="0.5" stroke="${GOLD}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M${p(0, 0)} L${p(len, 0)} M${p(len * 0.62, half)} L${p(len * 0.62, -half)}" stroke="${GOLD_PALE}" stroke-width="1.4" opacity="0.8"/>`
  );
}

const CIRCLE_X = 668;
const CIRCLE_Y = 720;
const CIRCLE_RX = 250;
const CIRCLE_RY = 128;

// The great circle the caster stands in.
export function mainCircle(): string {
  const [cx, cy, rx, ry] = [CIRCLE_X, CIRCLE_Y, CIRCLE_RX, CIRCLE_RY];
  const ring = (k: number, color: string, w: number, extra = '') =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx * k)}" ry="${f(ry * k)}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
  const spokes = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `M${f(cx + Math.cos(a) * rx * 0.12)},${f(cy - 10 + Math.sin(a) * ry * 0.1)} L${f(cx + Math.cos(a) * rx * 0.46)},${f(cy - 10 + Math.sin(a) * ry * 0.38)}`;
  }).join(' ');
  const swirl = (k: number, a0: number, a1: number, w: number, color: string) => {
    const pts = arc(cx, cy, rx * k, ry * k, a0, a1);
    const [ex, ey] = pts[pts.length - 1];
    return brush(pts, lens(w), color) + `<circle cx="${f(ex)}" cy="${f(ey)}" r="7" fill="#5fe6dc" stroke="#e6fffb" stroke-width="2.4"/>`;
  };
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx * 1.14)}" ry="${f(ry * 1.16)}" fill="#ffd94a" opacity="0.1"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#b0a838" opacity="0.22"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx * 0.9)}" ry="${f(ry * 0.9)}" fill="none" stroke="#f2c83a" stroke-width="${f(ry * 0.2)}" opacity="0.16"/>` +
    `<ellipse cx="${cx}" cy="${cy - 10}" rx="${f(rx * 0.48)}" ry="${f(ry * 0.4)}" fill="#4fae90" opacity="0.85"/>` +
    `<ellipse cx="${cx}" cy="${cy - 10}" rx="${f(rx * 0.3)}" ry="${f(ry * 0.26)}" fill="#7fd4b8" opacity="0.5"/>` +
    '<g filter="url(#glow)">' +
    ring(1, GOLD, 7) + ring(1, GOLD_PALE, 2.4) + ring(0.955, GOLD, 1.6, 'opacity="0.9"') +
    ring(0.8, GOLD, 4.4) + ring(0.8, GOLD_PALE, 1.6) + ring(0.76, GOLD, 1.4, 'opacity="0.8"') +
    ring(0.5, GOLD, 3.6) + ring(0.34, '#d8fff4', 1.8, 'opacity="0.8"') +
    ring(0.64, GOLD, 1.4, 'stroke-dasharray="3 9" opacity="0.9"') +
    `<path d="${spokes}" stroke="#d8fff4" stroke-width="1.3" opacity="0.7"/>` +
    runeBand(cx, cy, rx * 0.88, ry * 0.88, 46, 7.4, 71, GOLD_PALE) +
    swirl(0.68, 150, 228, 7, TEAL_LIGHT) + swirl(0.66, 330, 400, 7, TEAL_LIGHT) +
    swirl(0.38, 190, 270, 5, '#e6fffb') + swirl(0.36, 300, 370, 5, '#e6fffb') +
    crystal(cx - rx - 50, cy - 12, -1, 0, 98, 20) + crystal(cx + rx + 48, cy - 22, 1, 0, 72, 17) +
    crystal(cx - 10, cy - ry - 16, 0, -1, 40, 22) + crystal(cx + 18, cy + ry + 44, 0, 1, 72, 34) +
    // the crescent medallion on the near rim
    `<circle cx="${cx + 18}" cy="${cy + ry - 42}" r="24" fill="#f6b62c" fill-opacity="0.6" stroke="${GOLD_PALE}" stroke-width="2.6"/>` +
    `<path d="M${cx + 24},${cy + ry - 54} a13,13 0 1 0 8,21 a10.5,10.5 0 0 1 -8,-21 Z" fill="#fffbe0"/>` +
    `<path d="M${cx + 18},${cy + ry - 70} v-22 m-6,8 l6,-8 l6,8" fill="none" stroke="${GOLD_PALE}" stroke-width="2"/>` +
    '</g>' +
    `<ellipse cx="672" cy="738" rx="40" ry="9" fill="#33283d" opacity="0.4"/>` +
    caster(670, 734, 0.82)
  );
}

// [x, y, radius, pillar height, pillar is teal]
const SPELLS: Array<[number, number, number, number, boolean?]> = [
  [345, 166, 40, 0], [520, 243, 44, 84], [695, 197, 26, 56, true], [700, 296, 38, 56, true], [340, 356, 34, 0],
  [240, 428, 62, 50], [510, 417, 30, 24], [610, 388, 40, 0], [615, 345, 24, 30], [605, 467, 30, 30], [490, 505, 40, 74],
  [740, 460, 42, 0], [1005, 515, 38, 0], [1075, 540, 24, 40, true], [1186, 534, 34, 0], [1170, 452, 35, 44],
  [910, 615, 45, 0], [1300, 655, 55, 66, true], [1004, 714, 38, 0], [1240, 605, 20, 0], [1007, 275, 30, 40],
  [1085, 300, 18, 0], [1320, 392, 45, 66], [1460, 480, 35, 40], [1755, 457, 70, 88], [1672, 607, 62, 92, true],
  [1822, 702, 40, 30, true], [922, 885, 68, 80], [1252, 960, 50, 0], [1257, 827, 25, 0], [1875, 925, 72, 95],
  [1975, 965, 45, 75, true], [1600, 1027, 55, 68], [315, 692, 30, 0], [840, 326, 30, 0], [1155, 882, 40, 0],
  [1915, 656, 40, 0],
];

const BEAMS: Array<[number, number, number, number, string]> = [
  [950, 722, 204, 7, GOLD_PALE], [440, 660, 140, 7, GOLD_PALE], [572, 656, 160, 7, GOLD_PALE], [583, 652, 92, 6, TEAL_LIGHT],
  [777, 896, 136, 8, TEAL_LIGHT], [1257, 856, 116, 7, TEAL_LIGHT], [1345, 496, 86, 8, '#bfeefa'], [1005, 146, 86, 6, TEAL_LIGHT],
  [775, 322, 82, 6, GOLD_PALE], [370, 290, 50, 5, TEAL_LIGHT], [1432, 930, 50, 5, GOLD_PALE],
];

export function spells(): string {
  return (
    '<g filter="url(#glow)">' +
    SPELLS.map(([x, y, r, h, teal]) => spellCircle(x, y, r, h, teal ? TEAL_LIGHT : GOLD_PALE)).join('') +
    BEAMS.map(([x, y, h, w, c]) => beam(x, y, h, w, c)).join('') +
    '</g>'
  );
}

export function wardsAndDomes(): string {
  return (
    '<g filter="url(#glow)">' +
    ward(245, 436, 80) + ward(840, 336, 46) + ward(1000, 166, 46) + ward(1455, 449, 70) + ward(1186, 534, 44) +
    ward(1160, 874, 70) + ward(1915, 672, 92) + ward(315, 716, 46) +
    dome(235, 300, 85, 70) + dome(237, 597, 112, 130) + dome(703, 300, 36, 34) + dome(790, 945, 95, 55) +
    dome(1345, 812, 82, 70) + dome(1000, 718, 38, 24) +
    '</g>'
  );
}

export function frostMarks(): string {
  const flakes: Array<[number, number, number]> = [
    [362, 225, 12], [122, 277, 14], [180, 330, 14], [785, 432, 11], [1232, 748, 13], [1602, 462, 9], [1710, 545, 13],
    [1887, 475, 15], [1812, 1020, 12], [1840, 1050, 13], [1080, 922, 10], [852, 935, 9],
  ];
  const glints: Array<[number, number, number]> = [
    [485, 152, 6], [575, 226, 7], [150, 430, 9], [222, 690, 10], [390, 694, 9], [486, 574, 10], [532, 572, 8], [915, 656, 9],
    [985, 664, 6], [1205, 416, 14], [1205, 490, 9], [1272, 730, 7], [1600, 596, 8], [1748, 596, 8], [1668, 464, 9],
    [1790, 994, 8], [1432, 896, 16], [724, 890, 9], [826, 892, 9], [1306, 904, 10], [940, 340, 7], [960, 190, 6],
    [1490, 626, 6], [1988, 632, 9], [625, 936, 6],
  ];
  return (
    flakes.map(([x, y, s]) => snowflake(x, y, s)).join('') +
    snowflake(1905, 520, 24, '#ffe36a') +
    glints.map(([x, y, s]) => glint(x, y, s)).join('')
  );
}
