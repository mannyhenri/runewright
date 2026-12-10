// The Busiest Scene's ground: sunset sky, far hills, meadows, the braided river with its rocks
// and falls, and the stepped terraces. Drawing only.
import { STAGE_W, STAGE_H, rng, sky, sun, cloud, flyingBird } from '@runewright/render';
import { type P, f, smooth, blob, poly, brush, lens, arc, mesa, boulder, puff } from './busiest-scene-art';

const ID = 'busiest-scene';
const SEED = 20260;

const MEADOW = '#8f9638';
const MEADOW_LIT = '#aaa63a';
const MEADOW_DEEP = '#6c7e36';
const FOREST_FLOOR = '#4c6838';
const WATER = '#4aaed2';
const WATER_DEEP = '#3791c4';
const WATER_PALE = '#a5e2f0';
const FOAM = '#f2fdff';

export function backdrop(): string {
  const far: P[] = [[200, 160], [300, 110], [380, 90], [455, 60], [520, 84], [600, 100], [680, 120], [760, 122], [830, 104], [900, 78], [965, 52], [1020, 80], [1110, 124], [1110, 170], [200, 170]];
  const near: P[] = [[360, 170], [470, 122], [540, 110], [620, 130], [700, 114], [790, 138], [870, 120], [940, 130], [1030, 152], [1030, 175], [360, 175]];
  const ruin = '<path d="M336,134 V104 h8 v-6 h8 v36 Z M360,134 V92 h10 v6 h20 v-8 h10 v44 h-10 v-18 a10,13 0 0 0 -20,0 v18 Z M410,134 v-16 h9 v-8 h8 v24 Z" fill="#6c5290"/>';
  const birds: Array<[number, number, number]> = [[605, 35, 0.9], [662, 41, 0.9], [860, 60, 0.8], [551, 58, 0.7], [456, 71, 0.45]];
  return (
    sky(0, 0, STAGE_W, 200, ['#ea8680', '#f38c76', '#fb956c', '#fcae6a']) +
    cloud(490, 28, 150, '#f9b08a', 0.75) + cloud(1000, 28, 250, '#f7a88c', 0.75) + cloud(640, 62, 120, '#f8a070', 0.6) +
    sun(755, 62, 38) +
    cloud(790, 78, 100, '#f9a060', 0.85) + cloud(690, 66, 80, '#f9a060', 0.7) +
    poly(far, '#c9739c') + poly([[0, 150], [120, 120], [260, 128], [360, 160], [0, 190]], '#b97aa2') +
    poly(near, '#996aa2') +
    poly([[230, 160], [330, 132], [440, 136], [520, 160], [520, 180], [230, 180]], '#8a63a0') +
    ruin +
    birds.map(([x, y, s]) => flyingBird(x, y, s, '#3a2638')).join('')
  );
}

// The river: it leaves the horizon, winds past the terraces, floods the right half of the
// valley, and a second stream crosses the bottom under the hotbar.
const RIVER: P[] = [
  [650, 150], [810, 150], [770, 172], [716, 200], [702, 240], [668, 262], [650, 300], [690, 346], [770, 362],
  [860, 354], [1000, 386], [1060, 410], [1100, 440], [1250, 446], [1300, 456], [1400, 466], [1500, 478],
  [1600, 488], [1700, 500], [1770, 520], [1784, 566], [1710, 588], [1630, 598], [1574, 630], [1590, 672], [1680, 692],
  [1790, 708], [1830, 736], [1900, 744], [1960, 750], [2010, 770], [2010, 1140], [1820, 1140],
  [1790, 1090], [1750, 1040], [1710, 990], [1660, 946], [1590, 910], [1470, 870], [1400, 852], [1310, 862],
  [1292, 790], [1244, 746], [1110, 728], [1064, 700], [1044, 652], [1012, 620], [900, 616], [820, 606], [760, 586], [700, 572],
  [640, 540], [650, 500], [640, 460], [600, 420], [540, 400], [510, 370], [500, 350], [450, 345], [350, 332], [334, 300],
  [350, 270], [420, 255], [500, 250], [556, 226], [580, 196], [610, 168],
];
const LOWER_STREAM: P[] = [[650, 960], [700, 918], [770, 898], [860, 922], [960, 946], [1060, 925], [1180, 940], [1250, 962], [1270, 1000], [1000, 1010], [660, 1000]];
const LEFT_POOL: P[] = [[-10, 280], [40, 274], [70, 296], [60, 330], [20, 336], [-10, 330]];

// Center lines the current follows; bands and ripples are brushed along them.
const FLOWS: Array<[P[], number]> = [
  [[[730, 150], [700, 200], [640, 252], [520, 268], [400, 292], [450, 336], [580, 346], [622, 400], [640, 470], [760, 545], [900, 562], [1050, 610], [1200, 650], [1350, 690], [1500, 705], [1650, 745], [1850, 772], [2000, 800]], 90],
  [[[680, 360], [800, 402], [950, 440], [1100, 482], [1300, 500], [1450, 524], [1560, 580], [1520, 650], [1400, 700], [1340, 800], [1450, 836], [1560, 884], [1650, 960], [1750, 1024], [1900, 1040], [2000, 1090]], 110],
  [[[1000, 560], [1150, 520], [1300, 540], [1420, 610], [1560, 600], [1700, 570], [1880, 590]], 80],
  [[[1420, 760], [1560, 790], [1700, 900], [1820, 940], [1900, 880], [2000, 860]], 90],
  [[[1620, 1000], [1760, 990], [1880, 1050], [2000, 1010]], 80],
  [[[660, 960], [760, 930], [900, 950], [1060, 950], [1200, 950], [1330, 975]], 44],
];

function currents(): string {
  const r = rng(SEED + 2);
  const bandColors = ['#6cd0e8', '#3f9fd0', '#58bede', '#62c4e2', WATER_DEEP, '#7fd8ec'];
  const rippleColors = [FOAM, '#c9f3fa', '#8fe6f2', '#2f8fc4', '#8fe6f2'];
  let bands = '';
  let ripples = '';
  FLOWS.forEach(([path, spread]) => {
    const n = path.length;
    for (let i = 0; i < n * 5; i++) {
      const from = r() * 0.86;
      const span = (1.6 + r() * 2.4) / n;
      bands += brush(path, lens(10 + r() * 22), bandColors[i % bandColors.length], 'opacity="0.6"', (r() - 0.5) * spread * 1.5, from, Math.min(1, from + span));
    }
    for (let i = 0; i < n * 6; i++) {
      const from = r() * 0.92;
      const span = (0.7 + r() * 1.5) / n;
      ripples += brush(path, lens(2 + r() * 4), rippleColors[i % rippleColors.length], `opacity="${f(0.4 + r() * 0.4)}"`, (r() - 0.5) * spread * 1.7, from, Math.min(1, from + span));
    }
  });
  return bands + ripples;
}

// Rings of ripple around something standing in the water.
function eddy(cx: number, cy: number, rx: number, ry: number, turns = 3): string {
  let s = '';
  for (let k = 0; k < turns; k++) {
    const grow = 1 + k * 0.34;
    s += brush(arc(cx, cy, rx * grow, ry * grow, 10 + k * 70, 230 + k * 70), lens(5 - k), FOAM, 'opacity="0.85"');
    s += brush(arc(cx, cy, rx * grow * 1.12, ry * grow * 1.12, 200 + k * 50, 380 + k * 50), lens(4), '#8fe6f2', 'opacity="0.8"');
  }
  return s;
}

export function ground(): string {
  const r = rng(SEED + 1);
  let tufts = '';
  for (let i = 0; i < 80; i++) {
    const x = r() * 1500;
    const y = 330 + r() * 780;
    tufts += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(30 + r() * 80)}" ry="${f(6 + r() * 14)}" fill="${i % 3 === 0 ? MEADOW_DEEP : i % 3 === 1 ? MEADOW_LIT : '#7f8c36'}" opacity="0.55"/>`;
  }
  return (
    `<rect x="0" y="146" width="${STAGE_W}" height="${STAGE_H - 146}" fill="${MEADOW}"/>` +
    // the far bank under the mountains
    blob([[150, 200], [250, 160], [340, 142], [460, 150], [560, 172], [640, 190], [600, 230], [420, 250], [200, 250]], '#a3a23c') +
    blob([[300, 172], [350, 150], [430, 152], [470, 172], [400, 188], [330, 186]], MEADOW_LIT) +
    poly([[800, 146], [1110, 146], [1110, 200], [760, 200]], '#8a6a90') +
    // forest floor under the groves
    blob([[120, 190], [260, 170], [480, 210], [470, 275], [330, 270], [180, 262]], FOREST_FLOOR) +
    blob([[90, 330], [330, 345], [350, 470], [140, 470], [80, 400]], '#5c7838') +
    blob([[380, 330], [560, 352], [590, 385], [470, 380], [370, 368]], FOREST_FLOOR) +
    blob([[690, 262], [790, 200], [830, 260], [900, 300], [880, 352], [770, 362], [700, 340]], '#6c8038') +
    blob([[600, 470], [710, 480], [720, 560], [640, 545], [600, 500]], FOREST_FLOOR) +
    blob([[960, 724], [1100, 720], [1250, 744], [1300, 860], [1200, 850], [1000, 846]], FOREST_FLOOR) +
    blob([[1320, 900], [1450, 870], [1560, 940], [1700, 1050], [1740, 1140], [1300, 1140]], '#8fa036') +
    blob([[1340, 1040], [1500, 1060], [1600, 1140], [1300, 1140]], FOREST_FLOOR) +
    blob([[620, 940], [900, 960], [900, 1010], [620, 1010]], FOREST_FLOOR) +
    // scorched slopes the fire is climbing
    blob([[740, 300], [800, 240], [900, 190], [1000, 140], [1110, 150], [1320, 300], [2010, 300], [2010, 480], [1500, 480], [1300, 455], [1100, 440], [1000, 386], [880, 352], [900, 300]], '#4a3f44') +
    blob([[1100, 420], [1300, 380], [1500, 384], [1500, 490], [1300, 458], [1100, 442]], '#4a5c36') +
    blob([[850, 304], [960, 300], [1040, 330], [1060, 400], [1250, 400], [1310, 410], [1280, 452], [1100, 440], [1000, 386], [880, 352]], '#4a6638') +
    blob([[1480, 470], [1500, 410], [2010, 400], [2010, 780], [1800, 720], [1560, 690], [1560, 600], [1780, 520]], '#7c8a38') +
    blob([[1480, 480], [1500, 410], [2010, 400], [2010, 600], [1800, 580], [1780, 520]], '#3f5a44') +
    // the dark wood behind the birches
    blob([[-10, 220], [120, 196], [236, 222], [244, 300], [200, 400], [60, 440], [-10, 430]], '#3f6248') +
    tufts +
    blob([[130, 700], [330, 760], [600, 900], [640, 1010], [330, 1000], [130, 880]], '#b0a23c', 'opacity="0.85"') +
    // the darker turf the great circle is drawn on
    blob([[400, 600], [560, 560], [760, 570], [900, 620], [940, 720], [880, 830], [700, 880], [520, 860], [400, 780], [370, 690]], '#6e8038')
  );
}

export function water(): string {
  const d = smooth(RIVER, true);
  const stream = smooth(LOWER_STREAM, true);
  const pool = smooth(LEFT_POOL, true);
  const eddies =
    eddy(512, 306, 96, 22) + eddy(1488, 596, 84, 20) + eddy(1165, 596, 104, 22, 2) + eddy(1300, 660, 80, 20, 2) +
    eddy(1760, 952, 60, 16) + eddy(600, 416, 50, 13, 2) + eddy(745, 462, 60, 15, 2) + eddy(1560, 660, 70, 18, 2) +
    eddy(1000, 520, 56, 14, 2) + eddy(1380, 800, 110, 30, 2);
  return (
    `<defs><clipPath id="${ID}-water"><path d="${d}"/><path d="${stream}"/><path d="${pool}"/></clipPath></defs>` +
    `<path d="${d} ${stream} ${pool}" fill="${WATER}"/>` +
    `<g clip-path="url(#${ID}-water)">` +
    blob([[1500, 900], [1700, 880], [2010, 900], [2010, 1140], [1700, 1140], [1600, 1000]], WATER_DEEP, 'opacity="0.55"') +
    blob([[640, 150], [820, 150], [700, 250], [520, 280], [340, 300], [600, 220]], WATER_PALE, 'opacity="0.45"') +
    currents() + eddies +
    `<path d="${d}" fill="none" stroke="${FOAM}" stroke-width="7" opacity="0.6"/>` +
    '</g>'
  );
}

// Curtains of falling water: pale bands dropping from a lip, with foam where they land.
function fall(lip: P[], drop: number, lean: number, seed: number): string {
  const r = rng(seed);
  const foot = lip.map(([x, y], i) => [x + lean, y + drop * (0.8 + 0.2 * Math.sin(i * 1.3))] as P);
  let s = `<path d="${smooth(lip)} L${[...foot].reverse().map(([x, y]) => `${f(x)},${f(y)}`).join(' L')} Z" fill="#8fd4ee"/>`;
  for (let i = 0; i < lip.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const t = (k + r() * 0.6) / 3;
      const x0 = lip[i][0] + (lip[i + 1][0] - lip[i][0]) * t;
      const y0 = lip[i][1] + (lip[i + 1][1] - lip[i][1]) * t;
      const x1 = foot[i][0] + (foot[i + 1][0] - foot[i][0]) * t;
      const y1 = foot[i][1] + (foot[i + 1][1] - foot[i][1]) * t;
      s += brush([[x0, y0], [x0 + lean * 0.2, y0 + (y1 - y0) * 0.4], [x1, y1]], (u) => (5 + r() * 2) * (0.5 + u), k === 1 ? '#5fb4e0' : FOAM, 'opacity="0.9"');
    }
  }
  foot.forEach(([x, y], i) => { s += puff(x, y + 2, 1.5 + (i % 2) * 0.5, FOAM); });
  return s;
}

export function fallsAndRocks(): string {
  const rock = (pts: P[], top: P[], shade: P[], moss?: P[]) => boulder(pts, top, shade) + (moss ? blob(moss, '#8f9a34') : '');
  let foam = '';
  const r = rng(SEED + 3);
  const foamLine = (x0: number, x1: number, y: (x: number) => number, size: number) => {
    for (let x = x0; x < x1; x += 13) foam += puff(x + r() * 8, y(x) + (r() - 0.5) * 7, size * (0.7 + r() * 0.6), FOAM);
  };
  foamLine(1500, 1790, (x) => 752 + Math.sin(x / 50) * 6, 1.0);
  foamLine(1700, 1920, () => 880, 1.0);
  foamLine(1900, 2000, (x) => 770 + (x - 1900) * 0.3, 1.2);
  return (
    // boulders in the current and along the right bank
    rock([[1436, 600], [1450, 566], [1490, 552], [1530, 560], [1550, 600]], [[1450, 566], [1490, 552], [1530, 560], [1542, 582], [1486, 584]], [[1436, 600], [1450, 566], [1486, 584], [1480, 600]]) +
    rock([[1524, 666], [1540, 634], [1580, 624], [1612, 640], [1616, 668]], [[1540, 634], [1580, 624], [1612, 640], [1574, 648]], [[1524, 666], [1540, 634], [1574, 648], [1566, 668]]) +
    rock([[1612, 684], [1626, 652], [1690, 644], [1724, 662], [1722, 690]], [[1626, 652], [1690, 644], [1724, 662], [1668, 668]], [[1612, 684], [1626, 652], [1668, 668], [1660, 690]]) +
    rock([[1722, 704], [1738, 664], [1780, 654], [1806, 674], [1800, 710]], [[1738, 664], [1780, 654], [1806, 674], [1766, 682]], [[1722, 704], [1738, 664], [1766, 682], [1760, 710]]) +
    rock([[1866, 758], [1884, 718], [1940, 704], [1990, 718], [1996, 762]], [[1884, 718], [1940, 704], [1990, 718], [1936, 732]], [[1866, 758], [1884, 718], [1936, 732], [1926, 762]]) +
    // the upper falls pouring off the bank
    fall([[1530, 708], [1580, 696], [1640, 692], [1700, 694], [1756, 704]], 50, 14, SEED + 31) +
    brush([[1440, 716], [1520, 700], [1600, 688], [1700, 688], [1770, 700]], lens(9), FOAM, 'opacity="0.85"') +
    // the rock arch and the falls that curve around it
    fall([[1690, 822], [1730, 798], [1790, 786], [1850, 790], [1904, 812]], 62, 4, SEED + 32) +
    `<path d="M1722,876 V846 a30,34 0 0 1 60,0 V876 Z" fill="#5a8cc0"/>` +
    brush(arc(1752, 872, 44, 62, 186, 354), lens(11), FOAM) +
    brush(arc(1800, 850, 100, 62, 200, 330), lens(8), FOAM, 'opacity="0.9"') +
    rock([[1588, 874], [1596, 820], [1634, 794], [1684, 796], [1700, 822], [1694, 878]], [[1596, 820], [1634, 794], [1684, 796], [1700, 822], [1644, 832]], [[1588, 874], [1596, 820], [1644, 832], [1636, 878]], [[1612, 816], [1640, 800], [1680, 804], [1654, 820]]) +
    brush(arc(1614, 866, 90, 70, 176, 290), lens(10), FOAM, 'opacity="0.85"') +
    brush(arc(1770, 944, 100, 40, 150, 300), lens(9), FOAM, 'opacity="0.85"') +
    brush(arc(1780, 950, 74, 28, 160, 290), lens(6), '#8fe0ee', 'opacity="0.9"') +
    // the stepped rock island with the big circle on it
    rock([[1770, 952], [1784, 924], [1816, 918], [1836, 932], [1832, 954]], [[1784, 924], [1816, 918], [1836, 932], [1806, 938]], [[1770, 952], [1784, 924], [1806, 938], [1800, 954]]) +
    mesa([[1790, 936], [1850, 898], [1930, 890], [2010, 898], [2010, 986], [1950, 998], [1860, 988], [1800, 966]], 24, { top: '#7c8438', glow: '#8c8c38', seed: 4 }) +
    rock([[1936, 1072], [1950, 1030], [2010, 1022], [2010, 1076]], [[1950, 1030], [2010, 1022], [2010, 1044], [1976, 1046]], [[1936, 1072], [1950, 1030], [1976, 1046], [1970, 1076]]) +
    foam
  );
}

interface Terrace { top: P[]; depth: number; color?: string; glow?: string }

// Stepped terraces, far to near. Each top is listed clockwise from its left end.
const TERRACES: Terrace[] = [
  { top: [[430, 176], [500, 170], [556, 184], [566, 204], [520, 216], [450, 200]], depth: 26, color: '#9a9a40', glow: '#a9a640' },
  { top: [[440, 292], [500, 280], [560, 284], [588, 298], [540, 310], [470, 308]], depth: 26 },
  { top: [[646, 300], [690, 284], [744, 288], [764, 312], [730, 336], [680, 336]], depth: 34 },
  { top: [[124, 292], [190, 270], [270, 268], [326, 286], [332, 306], [260, 318], [170, 316]], depth: 44, glow: '#b0aa3c' },
  { top: [[336, 392], [420, 366], [490, 372], [530, 400], [560, 440], [500, 462], [420, 448], [350, 430]], depth: 36 },
  { top: [[150, 408], [240, 384], [330, 396], [346, 440], [270, 462], [180, 452]], depth: 30, color: '#84903a', glow: '#a0a03a' },
  { top: [[440, 492], [520, 480], [570, 500], [540, 526], [460, 522]], depth: 26 },
  { top: [[116, 560], [200, 520], [330, 524], [420, 556], [452, 600], [400, 636], [300, 650], [180, 630]], depth: 36, glow: '#a8a63a' },
  { top: [[40, 716], [130, 690], [250, 700], [300, 730], [240, 760], [120, 760]], depth: 20 },
  { top: [[872, 608], [910, 592], [970, 594], [1004, 612], [980, 636], [900, 640]], depth: 22, glow: '#a6a83a' },
  { top: [[1104, 536], [1150, 518], [1220, 518], [1266, 534], [1240, 558], [1150, 562]], depth: 18, color: '#7f9a38', glow: '#a8ae38' },
  { top: [[1500, 524], [1560, 510], [1640, 514], [1684, 530], [1640, 546], [1550, 548]], depth: 10, color: '#5c7a40', glow: '#6c8a40' },
  { top: [[1300, 900], [1340, 880], [1400, 884], [1424, 906], [1380, 924], [1320, 922]], depth: 30 },
];

export function terraces(): string {
  return TERRACES.map((t, i) => mesa(t.top, t.depth, { top: t.color ?? '#959a38', glow: t.glow ?? '#aaa83a', seed: i + 1 })).join('');
}
