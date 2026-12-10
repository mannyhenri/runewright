// "Six Spells in Action": a presentation sheet of six illustrated spell panels under a
// sunset header band.
import { UI, PALETTE, STAGE_W, STAGE_H, ICON_PATHS, logo, text, sky } from '@runewright/render';
import { SPELL_SCENES, SPELL_ICON_PATHS, SPELL_ICON_DOTS, type SpellScene } from './six-spells-scenes';
import { tree } from './six-spells-parts';

const PAGE = '#30282b';
const PLATE = '#3a2f2b';
const GOLD = '#f0b04a';
const DESIGN_SCALE = 1 / 1.344;

const COLS: Array<[number, number]> = [[12, 668], [682, 1322], [1336, 1988]];
// Each row: frame top, caption top, frame bottom.
const ROWS: Array<[number, number, number]> = [[113, 517, 580], [590, 1031, 1098]];
const CHAMFER = 20;
const INSET = 6;

function chamfered(x0: number, y0: number, x1: number, y1: number, c: number): string {
  return `M${x0 + c},${y0} H${x1 - c} L${x1},${y0 + c} V${y1 - c} L${x1 - c},${y1} H${x0 + c} L${x0},${y1 - c} V${y0 + c} Z`;
}

// A short rule ending in a four-point star, pointing toward the caption it flanks.
function flourish(x: number, y: number, dir: number, len: number): string {
  const tip = x + dir * len;
  return (
    `<path d="M${x},${y} H${tip}" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M${tip - dir * 9},${y} L${tip},${y - 8} L${tip + dir * 9},${y} L${tip},${y + 8} Z" fill="${GOLD}"/>`
  );
}

function badge(x: number, y: number, scene: SpellScene): string {
  const w = 96;
  const h = 106;
  const d = ICON_PATHS[scene.icon] ?? SPELL_ICON_PATHS[scene.icon];
  const k = 3.1;
  const dots = SPELL_ICON_DOTS[scene.icon]
    .map(([dx, dy]) => `<circle cx="${dx}" cy="${dy}" r="1.25" fill="${UI.glowGold}"/>`)
    .join('');
  return (
    `<path d="${chamfered(x, y, x + w, y + h, 20)}" fill="#3b2f22" stroke="${GOLD}" stroke-width="3.2" stroke-linejoin="round"/>` +
    `<g transform="translate(${x + w / 2} ${y + h / 2}) scale(${k})" filter="url(#glow)">` +
    `<path d="${d}" fill="none" stroke="${UI.glowGold}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</g>`
  );
}

function spellPanel(scene: SpellScene, index: number): string {
  const [x0, x1] = COLS[index % 3];
  const [y0, capY, y1] = ROWS[Math.floor(index / 3)];
  const clip = `six-spells-clip-${index}`;
  const [ox, oy] = scene.origin;
  const cx = (x0 + x1) / 2;
  const cy = capY + 29;
  const half = scene.name.length * 10.5 + 34;
  const corner = (x: number, y: number) =>
    `<path d="M${x},${y - 4.5} L${x + 4.5},${y} L${x},${y + 4.5} L${x - 4.5},${y} Z" fill="${PLATE}" stroke="${GOLD}" stroke-width="1.5"/>`;
  // The picture window is notched at its top corners and the caption plate at its bottom ones.
  const c = CHAMFER - 2;
  const notched = `M${x0 + INSET + c},${y0 + INSET} H${x1 - INSET - c} L${x1 - INSET},${y0 + INSET + c} V${capY} H${x0 + INSET} V${y0 + INSET + c} Z`;
  return (
    `<path d="${chamfered(x0, y0, x1, y1, CHAMFER)}" fill="${PLATE}" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round"/>` +
    `<clipPath id="${clip}"><path d="${notched}"/></clipPath>` +
    `<g clip-path="url(#${clip})"><g transform="translate(${(ox * DESIGN_SCALE).toFixed(2)} ${(oy * DESIGN_SCALE).toFixed(2)}) scale(${DESIGN_SCALE.toFixed(4)})">${scene.draw()}</g></g>` +
    `<path d="${notched}" fill="none" stroke="${GOLD}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M${x0 + INSET},${capY + 4} H${x1 - INSET} V${y1 - INSET - c} L${x1 - INSET - c},${y1 - INSET} H${x0 + INSET + c} L${x0 + INSET},${y1 - INSET - c} Z" fill="none" stroke="${GOLD}" stroke-width="1.8"/>` +
    corner(x0 + 12, y0 + 12) + corner(x1 - 12, y0 + 12) + corner(x0 + 12, y1 - 12) + corner(x1 - 12, y1 - 12) +
    badge(x0 + 14, y0 + 13, scene) +
    flourish(cx - half - 78, cy, 1, 78) + flourish(cx + half + 78, cy, -1, 78) +
    text(cx, cy + 13, scene.name, { size: 39, anchor: 'middle', fill: UI.cream, spacing: 0.5 })
  );
}

// The sunset landscape behind the logo and title.
function headerBand(): string {
  const far = '#8d5c90';
  const near = '#6b4c80';
  let pines = '';
  [[312, 62], [338, 54], [362, 70], [392, 66], [432, 58], [480, 62], [524, 70], [568, 76], [602, 80], [652, 74], [690, 82], [738, 66], [770, 84]]
    .forEach(([x, h]) => { pines += tree(x, 114, h * 1.15, 'dusk'); });
  [[1838, 44], [1878, 62], [1908, 78], [1938, 92], [1976, 66], [1998, 54], [1812, 30]]
    .forEach(([x, h]) => { pines += tree(x, 112, h); });
  return (
    sky(0, 0, STAGE_W, 112, ['#e8748e', '#f3876f', '#f9a25c', '#f7b464']) +
    `<rect x="0" y="12" width="300" height="5" fill="#f6c55a" opacity="0.7"/>` +
    `<path d="M1370,18 h180 l40,8 h-200 Z M1560,34 h150 l-30,6 h-140 Z M1830,22 h140 l-20,7 h-150 Z" fill="#f08a7a" opacity="0.7"/>` +
    `<circle cx="1747" cy="42" r="58" fill="#ffd77a" opacity="0.4"/><circle cx="1747" cy="42" r="33" fill="#fff3b8"/>` +
    `<path d="M1668,52 h160 l-24,6 h-120 Z" fill="#f6a65c" opacity="0.85"/>` +
    `<path d="M300,112 L330,30 L420,22 L500,36 L596,6 L700,34 L820,0 L1060,0 L1100,40 L1100,112 Z" fill="${far}"/>` +
    `<path d="M1280,112 L1400,52 L1470,74 L1580,44 L1700,82 L1790,56 L1900,84 L2000,50 L2000,112 Z" fill="${far}"/>` +
    `<path d="M300,112 L420,30 L470,44 L520,112 Z M1230,112 L1300,74 L1380,112 Z M1560,112 L1660,76 L1760,112 Z M1880,112 L1960,70 L2000,84 L2000,112 Z" fill="${near}"/>` +
    // The ruined arches on the ridge.
    `<path d="M1524,74 V44 h8 V34 h8 v8 h6 V28 h8 v6 h8 v-8 h10 v8 h8 V26 h10 v10 h8 v10 h6 V74 h-12 V56 a9,12 0 0 0 -18,0 V74 h-12 V54 a10,14 0 0 0 -20,0 V74 Z M1612,78 V66 h16 V78 h-5 v-6 a3,4 0 0 0 -6,0 v6 Z" fill="#6a4a7c"/>` +
    `<path d="M1380,112 C1440,84 1520,70 1600,76 C1680,82 1740,100 1800,112 Z" fill="#4a4338"/>` +
    pines +
    `<path d="M0,112 V84 C200,74 500,86 780,92 C900,96 1000,104 1100,112 Z" fill="${PAGE}"/>` +
    `<rect x="0" y="98" width="${STAGE_W}" height="16" fill="${PAGE}"/>`
  );
}

function titlePlaque(): string {
  const x0 = 606;
  const x1 = 1406;
  const y0 = 16;
  const y1 = 92;
  const cy = (y0 + y1) / 2;
  const d = `M${x0 + 26},${y0} H${x1 - 26} L${x1},${cy} L${x1 - 26},${y1} H${x0 + 26} L${x0},${cy} Z`;
  return (
    `<path d="${d}" fill="${PLATE}" stroke="${GOLD}" stroke-width="4.5" stroke-linejoin="round"/>` +
    flourish(642, cy, 1, 62) + flourish(1372, cy, -1, 62) +
    text(1007, 70, 'SIX SPELLS IN ACTION', { size: 49, anchor: 'middle', fill: UI.cream, spacing: 0.5 })
  );
}

export function sixSpells(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${PAGE}"/>` +
    headerBand() +
    titlePlaque() +
    logo(5, 8, 1.02, { nav: 'scene-select' }) +
    SPELL_SCENES.map(spellPanel).join('') +
    `<rect x="0" y="${STAGE_H - 4}" width="${STAGE_W}" height="4" fill="${PALETTE.ink}" opacity="0.4"/>`
  );
}
