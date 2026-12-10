// The Busiest Scene's forest fire, its smoke, and the wind vortex above it whose tail feeds
// the ribbons of wind that run down to the caster's staff. Drawing only.
import { rng } from '@runewright/render';
import {
  type P, type Flame, type Tree, f, blob, brush, lens, comet, arc, blaze, trees, glint,
  PINE_BURNT, PINE_CHAR, PINE_DARK,
} from './busiest-scene-art';

const SEED = 20300;
const SMOKE = '#553a55';
const SMOKE_LIT = '#6c5474';

export function smoke(): string {
  const puffs: Array<[number, number, number]> = [
    [1016, 160, 36], [1056, 132, 42], [1110, 104, 54], [1180, 84, 52], [1250, 62, 54], [1330, 36, 60], [960, 184, 26],
    [1100, 150, 70], [1200, 120, 90],
  ];
  const lit: Array<[number, number, number]> = [[1120, 100, 36], [1196, 78, 32], [1060, 136, 24], [1640, 60, 90]];
  return (
    `<path d="M980,200 C1040,150 1150,80 1300,30 L1420,-10 H2010 V340 H1000 Z" fill="${SMOKE}"/>` +
    puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SMOKE}"/>`).join('') +
    lit.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SMOKE_LIT}" opacity="0.6"/>`).join('') +
    // glow of the blaze on the underside of the smoke
    blob([[1280, 330], [1340, 180], [1460, 110], [1600, 90], [2010, 120], [2010, 340]], '#a8322e', 'opacity="0.9"') +
    blob([[760, 290], [900, 200], [1060, 190], [1250, 280], [1280, 340], [1080, 318], [760, 300]], '#7a3344', 'opacity="0.8"')
  );
}

// A row of flames along a base line, their size following `height` and wobbling by seed.
function flameRow(x0: number, x1: number, step: number, base: (x: number) => number, height: (x: number) => number, lean: number, seed: number): Flame[] {
  const r = rng(seed);
  const row: Flame[] = [];
  for (let x = x0; x <= x1; x += step * (0.7 + r() * 0.6)) {
    const h = height(x) * (0.6 + r() * 0.6);
    row.push([x, base(x), Math.max(16, h * (0.34 + r() * 0.16)), h, lean * (0.5 + r()) * (h / 100)]);
  }
  return row;
}

const BACK_LAYERS: Array<[number, string]> = [[1, '#d9382c'], [0.84, '#ec5229'], [0.58, '#f98d2a'], [0.34, '#fdb92e']];
const LOW_LAYERS: Array<[number, string]> = [[1, '#f2602a'], [0.8, '#f98d2a'], [0.6, '#fdb92e'], [0.4, '#ffe566']];

// Loose licks of flame that have torn free above the blaze.
function licks(): string {
  const list: Array<[P[], number]> = [
    [[[1338, 196], [1332, 170], [1352, 150], [1376, 138], [1396, 128]], 26],
    [[[1404, 150], [1396, 116], [1420, 92], [1452, 76], [1462, 56]], 34],
    [[[1496, 96], [1506, 68], [1526, 50], [1544, 30]], 22],
    [[[1588, 150], [1600, 136], [1612, 128]], 12],
    [[[1010, 196], [1004, 180], [1014, 168]], 10],
  ];
  return list.map(([pts, w]) =>
    brush(pts, (t) => w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.05)), 0.8) * (1 - t * 0.4), '#e8452c') +
    brush(pts, (t) => w * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.05)), 0.8) * (1 - t * 0.5), '#f8862c', '', w * 0.1, 0, 0.8)).join('');
}

const BURNT_UPPER: Tree[] = [
  [842, 292, 46], [870, 296, 38], [900, 302, 58], [930, 300, 46], [956, 302, 52], [1000, 302, 34], [1022, 302, 46],
  [1042, 296, 30], [1066, 302, 42], [1092, 300, 26], [1120, 300, 26], [1150, 304, 22],
  [1186, 346, 22], [1206, 350, 28], [1226, 346, 22], [1246, 352, 26], [1266, 350, 20],
  [1376, 292, 66], [1402, 288, 30], [1426, 292, 72], [1452, 288, 34], [1476, 292, 46], [1502, 292, 78], [1532, 292, 56],
  [1562, 298, 42], [1590, 300, 50],
];
const BURNT_LOWER: Tree[] = [
  [1330, 372, 42], [1352, 368, 36], [1372, 372, 52], [1402, 368, 46], [1446, 364, 46], [1482, 374, 42], [1506, 380, 56],
  [1542, 392, 62], [1576, 398, 42],
];
const CHARRED: Tree[] = [
  [962, 192, 46], [986, 188, 40], [1006, 184, 52], [1030, 192, 40], [1052, 188, 30], [906, 168, 26], [926, 172, 22],
  [940, 186, 34], [1076, 196, 26],
];

// Where the blaze meets unburnt ground, left to right.
const fireFoot = (x: number) => (x < 1500 ? 384 : 412);

export function fire(): string {
  const far = flameRow(720, 1250, 26, (x) => 300 - Math.max(0, x - 1100) * 0.1, (x) => (x < 830 ? 30 + (x - 720) * 0.5 : x < 1020 ? 150 : 130), 46, SEED + 1);
  const backWall = flameRow(1350, 2010, 44, () => 330, (x) => (x < 1420 ? 150 + (x - 1350) * 1.6 : 290), 16, SEED + 2);
  const mainWall = flameRow(1290, 2010, 30, (x) => fireFoot(x) - 14, () => 120, 22, SEED + 3);
  const midRow = flameRow(1040, 1300, 30, (x) => 366 + (x - 1040) * 0.08, () => 84, 60, SEED + 4);
  const lowRow = flameRow(1300, 2010, 28, fireFoot, () => 90, 24, SEED + 5);
  const r = rng(SEED + 6);
  let charRow = '';
  for (let x = 1500; x < 2000; x += 22 + r() * 16) charRow += `${x.toFixed(0)},${(424 + r() * 14).toFixed(0)},${(40 + r() * 34).toFixed(0)} `;
  const charTrees: Tree[] = charRow.trim().split(' ').map((s) => s.split(',').map(Number) as Tree);
  let cinders = '';
  for (let i = 0; i < 70; i++) {
    const x = 760 + r() * 1240;
    const y = 120 + r() * 300;
    cinders += `<rect x="${f(x)}" y="${f(y)}" width="${f(2 + r() * 3)}" height="${f(2 + r() * 3)}" fill="${i % 2 ? '#ffd24a' : '#f98d2a'}" transform="rotate(45 ${f(x)} ${f(y)})"/>`;
  }
  return (
    trees(CHARRED, PINE_CHAR) +
    blaze(backWall, BACK_LAYERS) + licks() +
    blaze(far, BACK_LAYERS) + blaze(mainWall) +
    trees(BURNT_UPPER, PINE_BURNT) +
    blaze(midRow, LOW_LAYERS) + blaze(lowRow, LOW_LAYERS) +
    trees(BURNT_LOWER, PINE_BURNT) + trees(charTrees, PINE_CHAR) +
    trees([[1250, 444, 40], [1292, 442, 36], [1322, 444, 46], [1346, 448, 40]], PINE_DARK) +
    cinders +
    // smoke rolling off the right-hand edge
    blob([[1870, 336], [1940, 310], [2010, 300], [2010, 440], [1960, 430], [1890, 400]], '#6a3f62', 'opacity="0.85"')
  );
}

const WIND_BLUE = '#9fdff6';
const WIND_PALE = '#e9f7ff';
const VEIL = '#a06fdd';
const VEIL_PALE = '#d7b8fb';

// The vortex: a veil of mana sweeping in from the top right, crescents of wind wrapping
// round a tight spiral, and a funnel that drops from its eye and trails away down-left.
export function vortex(): string {
  const funnel: P[] = [[1236, 222], [1284, 250], [1286, 286], [1258, 318], [1206, 344], [1136, 366], [1050, 392], [960, 420], [866, 452]];
  const funnelWidth = (t: number) => 74 * Math.pow(1 - t, 1.7) + 14 * (1 - t) + 3;
  const sweep: P[] = [[1610, -12], [1500, 22], [1400, 52], [1300, 92], [1220, 132], [1164, 172], [1146, 210], [1166, 240], [1206, 254]];
  const ring = (rx: number, ry: number, a0: number, a1: number, w: number, color: string, opacity = 1) =>
    brush(arc(1236, 214, rx, ry, a0, a1, 0, 13), lens(w, 0.5), color, `opacity="${opacity}"`);
  return (
    `<ellipse cx="1240" cy="206" rx="120" ry="70" fill="#4a3560" opacity="0.55"/>` +
    // the veil sweeping in over the top of the spiral
    brush(sweep, (t) => 4 + 40 * Math.pow(Math.sin(Math.PI * t), 1.6), VEIL, 'opacity="0.55"') +
    brush(sweep, (t) => 2 + 8 * Math.sin(Math.PI * t), VEIL_PALE, 'opacity="0.6"', -9, 0.05, 0.9) +
    // streaks of wind high in the smoke
    brush([[1186, 78], [1280, 62], [1390, 64], [1490, 52]], lens(8), WIND_BLUE) +
    brush([[1420, 40], [1480, 22], [1530, 0]], lens(5), WIND_BLUE, 'opacity="0.8"') +
    // crescents of wind down the left side
    brush([[1296, 90], [1190, 98], [1106, 128], [1068, 170], [1078, 212], [1112, 238]], lens(13, 0.6), WIND_BLUE, 'opacity="0.85"') +
    brush([[1270, 96], [1186, 106], [1112, 136], [1080, 172], [1088, 206]], lens(5), WIND_PALE, '', 3) +
    brush([[1210, 128], [1140, 150], [1110, 186], [1124, 218]], lens(9), WIND_PALE, 'opacity="0.95"') +
    // the spiral
    ring(98, 60, 176, 372, 18, VEIL_PALE, 0.9) + ring(78, 46, 190, 350, 8, '#ffffff', 0.95) +
    brush([[1326, 158], [1372, 192], [1372, 234], [1336, 262], [1294, 272]], lens(18, 0.6), VEIL, 'opacity="0.9"') +
    brush([[1340, 176], [1360, 204], [1352, 236], [1324, 256]], lens(6), VEIL_PALE, 'opacity="0.9"') +
    `<ellipse cx="1240" cy="226" rx="54" ry="27" fill="#7fa6dc"/>` +
    ring(40, 18, 170, 420, 7, '#dff0ff') + ring(22, 9, 20, 300, 5, '#ffffff') +
    // the funnel and its tail
    brush(funnel, funnelWidth, '#7fa6dc', 'opacity="0.95"') +
    brush(funnel, (t) => funnelWidth(t) * 0.4, '#b9d2f4', 'opacity="0.9"', -8) +
    brush(funnel, (t) => funnelWidth(t) * 0.18, '#5f84c8', 'opacity="0.8"', 12, 0, 0.6) +
    brush(funnel, (t) => 4 * (1 - t) + 1.6, '#ffffff', '', -18, 0.04, 0.8) +
    brush(funnel, (t) => 3 * (1 - t) + 1.6, '#ffffff', '', 4, 0.1, 0.95) +
    brush(arc(1282, 256, 36, 12, 0, 190, 20), lens(6), '#ffffff') +
    brush(arc(1276, 292, 30, 10, 0, 190, -10), lens(5), '#e9f7ff') +
    brush(arc(1246, 322, 24, 8, 0, 190, -30), lens(5), '#ffffff') +
    brush([[1210, 350], [1130, 380], [1040, 406], [940, 438], [840, 470]], comet(18), '#c8b6f4', 'opacity="0.55"', 10) +
    // glints caught in the wind
    glint(1070, 96, 20) + glint(1070, 96, 9, '#fff6c0') + glint(1368, 88, 10) + glint(1326, 140, 7) + glint(1414, 32, 9) +
    `<circle cx="1334" cy="50" r="6" fill="none" stroke="#e2c8ff" stroke-width="2"/>` +
    `<circle cx="1570" cy="16" r="7" fill="none" stroke="#e2c8ff" stroke-width="2"/>`
  );
}

const STAFF_TIP: P = [713, 620];

// Ribbons of wind fanning out from the staff toward the vortex and across the water.
export function wind(): string {
  const [sx, sy] = STAFF_TIP;
  const ribbon = (pts: P[], w: number, color: string, opacity = 0.95) =>
    brush([[sx, sy], ...pts], (t) => w * (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(1, t + 0.08)), 0.6)), color, `opacity="${opacity}"`);
  return (
    // broad pale sweeps
    ribbon([[740, 540], [800, 460], [900, 400], [1040, 364], [1200, 352], [1330, 356]], 8, '#9fe6f4', 0.75) +
    ribbon([[760, 560], [840, 480], [960, 420], [1100, 392], [1240, 372]], 6, '#8feaf4') +
    ribbon([[730, 560], [770, 470], [850, 380], [960, 330], [1080, 320]], 5, '#c9f3fa', 0.75) +
    ribbon([[790, 580], [900, 530], [1010, 512], [1120, 540], [1200, 590]], 5, '#bff3fa', 0.8) +
    ribbon([[800, 596], [920, 560], [1040, 560], [1150, 600], [1240, 660]], 4, '#ffffff', 0.75) +
    // warm strands that cross them
    ribbon([[760, 580], [840, 548], [920, 520], [968, 456], [1010, 404], [1110, 392], [1250, 400], [1340, 384]], 7, '#f9813a') +
    ribbon([[770, 590], [860, 552], [940, 500], [990, 430], [1080, 410], [1200, 412]], 5, '#ffd75a') +
    ribbon([[750, 570], [830, 520], [930, 480], [1040, 440], [1160, 412], [1290, 370]], 6, '#b58af0', 0.85) +
    ribbon([[745, 590], [810, 560], [900, 548], [990, 520], [1090, 470], [1220, 440]], 5, '#ffffff', 0.9) +
    // loose arcs of wind out over the river
    brush([[1050, 620], [1140, 590], [1240, 580], [1330, 600]], lens(5), '#dff8ff', 'opacity="0.8"') +
    brush([[1010, 470], [1100, 440], [1220, 426], [1330, 436]], lens(6), '#f9813a', 'opacity="0.9"') +
    brush([[860, 150], [800, 170], [770, 196]], lens(8), '#c9f0fa', 'opacity="0.9"') +
    brush([[900, 196], [840, 190], [800, 206]], lens(7), '#c9f0fa', 'opacity="0.9"') +
    brush([[1004, 250], [1100, 330], [1200, 356]], lens(4), '#ffffff', 'opacity="0.7"') +
    `<circle cx="${sx}" cy="${sy}" r="22" fill="#ffffff" opacity="0.55"/>` + glint(sx, sy, 30, '#ffffff')
  );
}
