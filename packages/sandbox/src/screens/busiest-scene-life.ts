// The Busiest Scene's living things: pine and frost-pine groves, the herds, the birches on the
// left edge and the flowers and rocks in the foreground. Drawing only.
import { rng } from '@runewright/render';
import {
  type P, type Beast, type Tree, f, poly, blob, boulder, trees, beast, puff, PINE_DARK, PINE_FAR, PINE_FROST,
} from './busiest-scene-art';

const SEED = 20400;
const HERD = '#4a2a2c';
const DOE = '#9a4a26';

// [x of trunk base, y of trunk base, height]
const FAR_PINES: Tree[] = [
  [440, 152, 16], [456, 156, 20], [472, 158, 16], [490, 162, 22], [506, 164, 18], [522, 168, 22], [540, 172, 18],
  [560, 176, 22], [580, 180, 18], [600, 184, 22], [616, 188, 18], [632, 192, 20], [286, 182, 28], [262, 192, 34],
  [906, 168, 24], [924, 172, 20],
];
const DARK_PINES: Tree[] = [
  // top left
  [207, 216, 56], [226, 242, 70], [242, 206, 44], [300, 216, 40], [316, 206, 34], [380, 256, 46], [400, 264, 50],
  [422, 264, 40], [446, 266, 42], [466, 262, 34], [430, 242, 30], [192, 352, 36], [202, 368, 40],
  [400, 362, 50], [438, 376, 46], [478, 352, 36], [496, 354, 30], [512, 352, 28], [522, 366, 30], [546, 374, 28], [562, 380, 26],
  // right bank of the upper river
  [766, 242, 56], [783, 216, 46], [736, 256, 40], [716, 272, 34], [750, 276, 46], [800, 278, 50], [692, 282, 30],
  [770, 332, 46], [746, 346, 40], [820, 380, 56], [850, 386, 50], [702, 332, 30], [726, 342, 34],
  // around the middle of the river
  [626, 522, 56], [652, 538, 62], [686, 542, 56], [666, 502, 40], [706, 512, 30],
  [1076, 542, 80], [1100, 552, 70], [1040, 532, 60], [1012, 526, 40], [1052, 502, 40], [960, 520, 40],
  [1242, 442, 46], [1312, 442, 60], [1290, 456, 40],
  // the grove below the river
  [1076, 792, 140], [1136, 802, 110], [1030, 812, 90], [1010, 832, 60], [1270, 842, 80], [970, 812, 50],
  // right side
  [1500, 500, 40], [1590, 500, 46], [1680, 500, 40], [1720, 512, 50], [1800, 522, 90], [1870, 532, 100],
  [1980, 562, 160], [1930, 542, 80], [1760, 502, 60], [1600, 642, 34], [1690, 656, 24],
  [1958, 892, 120], [1920, 882, 50], [1850, 892, 44],
  // the bottom meadow
  [1376, 952, 60], [1402, 936, 86], [1446, 946, 96], [1490, 966, 106], [1556, 986, 100], [1612, 1012, 76],
  [1642, 1016, 96], [1706, 1052, 96], [1790, 1076, 90], [1840, 1092, 70], [1336, 1100, 90], [1386, 1112, 96],
  [1442, 1112, 86], [1470, 1131, 70], [1420, 1131, 60],
  [1530, 944, 90], [1590, 966, 90], [1650, 996, 80], [1700, 1030, 90], [1570, 1066, 80],
  // thickening the woods of the upper left
  [900, 356, 44], [930, 362, 50], [962, 368, 40], [1000, 378, 46], [1040, 392, 50], [1076, 404, 40], [1120, 416, 50],
  [1160, 424, 44], [1200, 430, 50], [1150, 380, 36], [1100, 366, 34], [1060, 352, 30],
  [196, 190, 34], [214, 196, 40], [232, 186, 30], [176, 204, 30], [410, 300, 34], [470, 316, 36], [500, 322, 40],
  [530, 320, 34], [556, 326, 36], [446, 318, 30], [600, 404, 40], [626, 412, 46], [654, 410, 36], [680, 420, 44],
  [712, 424, 36], [646, 470, 40], [676, 476, 46], [716, 478, 40], [744, 484, 34], [590, 520, 36], [566, 530, 30],
  [80, 380, 60], [60, 420, 70], [130, 330, 44], [200, 320, 40], [160, 250, 40], [120, 260, 50],
  [662, 986, 92], [722, 990, 100], [772, 992, 78], [822, 992, 100], [702, 962, 50],
];
const FROST_PINES: Tree[] = [
  [255, 240, 74], [292, 250, 60], [325, 266, 76], [350, 264, 46], [276, 222, 30],
  [110, 396, 70], [146, 392, 66], [166, 382, 40], [243, 398, 50], [280, 396, 40], [216, 402, 36],
  [426, 356, 46], [446, 364, 38], [776, 356, 36], [798, 354, 44],
  [1236, 540, 70], [1426, 442, 50], [1458, 442, 64],
  [1090, 822, 130], [1200, 832, 150], [1150, 802, 80], [1056, 802, 60], [1000, 762, 50],
  [1156, 922, 76], [1190, 916, 56], [1126, 916, 40],
  [1535, 540, 90], [1568, 540, 60], [1598, 536, 56], [1626, 540, 66], [1466, 512, 46],
  [1836, 646, 128], [1800, 628, 96], [1935, 560, 110], [1985, 566, 120],
  [1905, 694, 108], [1856, 690, 80], [1950, 684, 72], [1816, 566, 80], [1872, 580, 70], [1890, 630, 80],
  [1496, 1131, 70], [1522, 1131, 50],
];

export function forests(): string {
  const all: Tree[] = [
    ...FAR_PINES.map(([x, y, h]) => [x, y, h, PINE_FAR] as Tree),
    ...DARK_PINES.map(([x, y, h]) => [x, y, h, PINE_DARK] as Tree),
    ...FROST_PINES.map(([x, y, h]) => [x, y, h, PINE_FROST] as Tree),
  ];
  return trees(all);
}

type Herd = [Beast, number, number, number, string, boolean?];

const HERDS: Herd[] = [
  // under the far dome
  ['deer', 184, 292, 0.5, HERD], ['stag', 222, 294, 0.56, HERD], ['deer', 262, 300, 0.52, '#7a3424'],
  // the middle terraces
  ['boar', 352, 386, 0.42, HERD, true], ['deer', 396, 416, 0.6, HERD], ['boar', 436, 426, 0.44, HERD],
  ['deer', 486, 398, 0.52, HERD, true], ['deer', 462, 440, 0.34, HERD], ['deer', 372, 320, 0.36, HERD, true],
  ['deer', 418, 168, 0.3, HERD], ['boar', 398, 170, 0.22, HERD],
  // the big herd under the near dome
  ['stag', 202, 536, 0.6, HERD], ['deer', 142, 574, 0.72, HERD], ['deer', 192, 578, 0.5, HERD],
  ['stag', 258, 572, 1.05, '#6a3020'], ['deer', 284, 608, 0.84, HERD], ['stag', 358, 604, 1.08, '#7a3a22'],
  // running down the slope
  ['stag', 104, 720, 0.6, HERD, true], ['stag', 142, 770, 0.86, '#6a3020'], ['rabbit', 214, 760, 0.9, HERD],
  ['deer', 250, 800, 0.8, HERD], ['boar', 330, 850, 1.1, HERD], ['boar', 386, 858, 0.5, HERD],
  ['boar', 432, 858, 0.5, HERD], ['fox', 488, 890, 0.9, '#7a3420'], ['rabbit', 386, 934, 1.0, HERD],
  ['rabbit', 496, 966, 1.0, HERD], ['rabbit', 564, 986, 1.0, HERD],
  // along the bottom bank
  ['deer', 956, 968, 0.6, DOE], ['deer', 1010, 972, 0.5, DOE], ['deer', 1052, 962, 0.56, DOE],
  ['stag', 1112, 968, 0.86, DOE], ['deer', 1160, 972, 0.5, DOE], ['stag', 1320, 938, 0.5, HERD, true],
  ['rabbit', 1368, 946, 1.0, HERD], ['bear', 1440, 972, 1.05, '#4a2a26'], ['boar', 1500, 982, 0.5, HERD],
  ['rabbit', 1552, 1000, 0.9, HERD], ['stag', 1320, 912, 0.5, HERD], ['deer', 1286, 920, 0.44, HERD],
  // crossing the water
  ['stag', 925, 612, 0.56, '#6a5a52'], ['deer', 1320, 562, 0.5, DOE], ['deer', 1278, 556, 0.34, DOE],
  ['deer', 1340, 540, 0.44, '#5a6a8a', true], ['deer', 1050, 686, 0.42, HERD], ['deer', 1078, 672, 0.42, HERD],
  ['deer', 1100, 652, 0.44, HERD], ['deer', 1436, 656, 0.5, DOE, true], ['deer', 1324, 806, 0.44, DOE],
  ['deer', 1360, 832, 0.5, DOE], ['stag', 1408, 812, 0.78, DOE], ['deer', 1452, 790, 0.56, DOE],
  ['deer', 1444, 836, 0.42, DOE, true], ['deer', 1326, 778, 0.5, HERD], ['deer', 1400, 850, 0.4, '#5a5a6a', true],
  ['deer', 1484, 800, 0.36, '#5a5a6a', true],
];

export function herds(): string {
  const dust: P[] = [[240, 600], [182, 776], [276, 808], [368, 852], [456, 934], [540, 976], [450, 892], [1200, 980], [1392, 960], [1340, 950]];
  return (
    dust.map(([x, y]) => puff(x, y, 0.9)).join('') +
    HERDS.map(([kind, x, y, size, color, flip]) => beast(kind, x, y, size, color, flip ?? false)).join('')
  );
}

const LEAF = ['#f0ac1c', '#f6b824', '#f9c53a', '#e39a18'];

// A mass of birch leaves: overlapping lobed clumps in a few golds.
function foliage(cx: number, cy: number, rx: number, ry: number, n: number, r: () => number): string {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const k = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * k;
    const y = cy + Math.sin(a) * ry * k;
    const rad = 13 + r() * 9;
    const lobes: P[] = Array.from({ length: 10 }, (_, j) => {
      const b = (j / 10) * Math.PI * 2;
      const reach = rad * (j % 2 ? 0.84 : 1.1);
      return [x + Math.cos(b) * reach, y + Math.sin(b) * reach] as P;
    });
    s += blob(lobes, LEAF[i % LEAF.length]);
  }
  return s;
}

// A white birch trunk from its foot up to its top, with dark eye marks down its sides.
function trunk(foot: P, top: P, w: number, r: () => number): string {
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const t = 0.05 + i * 0.08;
    const x = foot[0] + (top[0] - foot[0]) * t;
    const y = foot[1] + (top[1] - foot[1]) * t;
    const side = i % 2 ? 1 : -1;
    const len = w * (0.3 + r() * 0.35);
    ticks += `<path d="M${f(x + side * w * 0.5)},${f(y - 6)} L${f(x + side * (w * 0.5 - len))},${f(y + 2)} L${f(x + side * w * 0.5)},${f(y + 9)} Z" fill="#4a3444"/>`;
  }
  return (
    poly([[foot[0] - w / 2, foot[1]], [top[0] - w * 0.36, top[1]], [top[0] + w * 0.36, top[1]], [foot[0] + w / 2, foot[1]]], '#f4e6d8') +
    poly([[foot[0] + w * 0.14, foot[1]], [top[0] + w * 0.1, top[1]], [top[0] + w * 0.36, top[1]], [foot[0] + w / 2, foot[1]]], '#e0b8b4') +
    ticks
  );
}

export function birches(): string {
  const r = rng(SEED + 1);
  const branch = (d: string, w = 4) => `<path d="${d}" fill="none" stroke="#4a3444" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (
    foliage(46, 100, 40, 40, 18, r) + foliage(180, 96, 70, 36, 24, r) +
    branch('M70,340 L130,250 L180,180 L230,150 M130,250 L170,236 M22,330 L8,250 M76,300 L40,240 L20,180 M180,180 L200,120', 5) +
    trunk([22, 700], [24, 120], 24, r) + trunk([40, 760], [96, 70], 40, r) +
    `<path d="M92,214 L150,112 L162,118 L104,226 Z" fill="#f8eee2"/>` +
    branch('M60,560 L110,520 L150,500 M50,600 L20,560 M46,420 L10,380', 4) +
    foliage(140, 194, 44, 42, 18, r) + foliage(50, 208, 22, 18, 4, r) + foliage(18, 258, 22, 22, 4, r) +
    foliage(80, 486, 74, 44, 32, r) + foliage(24, 740, 30, 40, 6, r)
  );
}

function lupines(x0: number, x1: number, y0: number, y1: number, n: number, seed: number, gold = false): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    const h = 50 + r() * 44;
    const color = gold ? ['#f6b921', '#f9cf45'] : i % 3 === 2 ? ['#e2a6f0', '#c98ae6'] : ['#b98af0', '#8f66d0'];
    s += `<path d="M${f(x)},${f(y)} v${f(-h)}" stroke="#5f7a2a" stroke-width="3"/>` +
      `<path d="M${f(x)},${f(y - 4)} l-12,-12 M${f(x)},${f(y - 8)} l12,-10" stroke="#5f7a2a" stroke-width="4" stroke-linecap="round"/>`;
    for (let k = 0; k < 8; k++) {
      s += `<ellipse cx="${f(x + (k % 2 ? 5 : -5))}" cy="${f(y - h * (0.34 + k * 0.09))}" rx="${f(7 - k * 0.6)}" ry="${f(5.4 - k * 0.4)}" fill="${color[k % 2]}"/>`;
    }
  }
  return s;
}

function daisies(list: P[], gold = false): string {
  return list.map(([x, y]) => {
    let petals = '';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      petals += `<ellipse cx="${f(x + Math.cos(a) * 7)}" cy="${f(y + Math.sin(a) * 6)}" rx="5.4" ry="4.4" fill="${gold ? '#f9c62c' : '#fff8e6'}"/>`;
    }
    return petals + `<circle cx="${x}" cy="${y}" r="3.4" fill="${gold ? '#e98a1c' : '#e8452c'}"/>`;
  }).join('');
}

export function foreground(): string {
  const r = rng(SEED + 2);
  const leaves = (x0: number, x1: number, y0: number, y1: number, n: number) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0);
      const y = y0 + r() * (y1 - y0);
      s += `<path d="M${f(x)},${f(y)} q${f(-10 - r() * 8)},${f(-14)} ${f(-4)},${f(-30 - r() * 14)} q${f(10)},${f(12)} 4,${f(30)} Z" fill="${i % 2 ? '#4f6f2c' : '#6f8a2e'}"/>`;
    }
    return s;
  };
  return (
    // flower bank above the rocks
    leaves(0, 300, 800, 930, 40) +
    foliage(86, 800, 50, 44, 10, r) + lupines(8, 52, 800, 840, 4, SEED + 3) +
    daisies([[62, 820], [90, 842], [118, 858], [58, 850]]) +
    boulder([[0, 846], [86, 850], [116, 890], [120, 984], [0, 1000]], [[0, 846], [86, 850], [116, 890], [50, 900], [0, 892]], [[116, 890], [120, 984], [60, 1000], [50, 900]], '#84687c') +
    leaves(150, 420, 880, 1000, 40) +
    lupines(160, 240, 870, 900, 5, SEED + 4) + lupines(266, 290, 916, 932, 2, SEED + 5) +
    daisies([[246, 910], [392, 896], [330, 954]]) + daisies([[306, 926], [340, 962], [316, 990], [300, 904]], true) +
    boulder(
      [[0, 1131], [0, 970], [60, 950], [150, 918], [250, 930], [300, 960], [320, 1131]],
      [[0, 970], [60, 950], [150, 918], [250, 930], [300, 960], [250, 986], [176, 1010], [40, 1010]],
      [[300, 960], [320, 1131], [200, 1131], [176, 1010], [250, 986]],
    ) +
    poly([[58, 966], [100, 958], [146, 964], [124, 974], [140, 984], [96, 986], [70, 978]], '#8f9a30') +
    leaves(320, 620, 1010, 1130, 50) +
    lupines(340, 392, 1010, 1036, 4, SEED + 6) + lupines(450, 530, 1070, 1090, 5, SEED + 7, true) +
    lupines(540, 592, 1100, 1128, 4, SEED + 8) + daisies([[400, 1030], [424, 1046], [402, 1000]]) +
    boulder([[312, 1131], [340, 1076], [420, 1062], [474, 1086], [500, 1131]], [[340, 1076], [420, 1062], [474, 1086], [410, 1098]], [[410, 1098], [474, 1086], [500, 1131], [420, 1131]]) +
    // rocks in the bottom right corner
    boulder([[1548, 1131], [1600, 1060], [1700, 1040], [1790, 1075], [1820, 1131]], [[1600, 1060], [1700, 1040], [1790, 1075], [1690, 1092]], [[1690, 1092], [1790, 1075], [1820, 1131], [1700, 1131]]) +
    boulder([[1806, 1131], [1840, 1082], [1930, 1058], [2000, 1070], [2000, 1131]], [[1840, 1082], [1930, 1058], [2000, 1070], [1930, 1096]], [[1930, 1096], [2000, 1070], [2000, 1131], [1936, 1131]])
  );
}
