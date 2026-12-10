// The landing screen: title over a landscape banner, twelve scene cards, four buttons.
import { STAGE_W, STAGE_H, text, icon, compassStar } from '@runewright/render';
import { type Pt, land, line, ribbon, pineRow, birchTrunk, leafMass, ruin, cloudBank, gradientRect } from './scene-select-art';
import { SCENE_CARDS, type SceneCard } from './scene-select-cards';

const PAGE = '#2b2428';
const PLATE = '#271f1f';
const GOLD = '#f2b545';
const CREAM = '#f8ecc8';

// Card grid, measured from the design.
const CARD_W = 456;
const COLUMN_X = [50, 531, 1012, 1494];
// Each row: top of the card, top of its label strip, bottom of the card.
const ROWS = [
  { top: 208, label: 387, bottom: 445 },
  { top: 465, label: 640, bottom: 700 },
  { top: 718, label: 906, bottom: 966 },
];
// Where each label's icon and name start, measured from the card's left edge.
const LABEL_X: Array<[number, number]> = [
  [140, 188], [133, 189], [131, 184], [130, 185],
  [135, 190], [97, 147], [119, 173], [135, 194],
  [108, 159], [121, 177], [121, 173], [80, 134],
];
const SELECTED = 1;

// Icons the kit does not have, drawn in the kit's 24-unit box centred on zero.
const OWN_ICONS: Record<string, string> = {
  waves: 'M-10,-6 q3.3,-4 6.6,0 t6.7,0 t6.7,0 M-10,0 q3.3,-4 6.6,0 t6.7,0 t6.7,0 M-10,6 q3.3,-4 6.6,0 t6.7,0 t6.7,0',
  spark: 'M0,-11 Q1.5,-1.5 11,0 Q1.5,1.5 0,11 Q-1.5,1.5 -11,0 Q-1.5,-1.5 0,-11 Z',
  sun: 'M5,0 A5,5 0 1 1 -5,0 A5,5 0 1 1 5,0 M0,-8 V-11 M0,8 V11 M-8,0 H-11 M8,0 H11 M5.7,-5.7 L7.8,-7.8 M-5.7,-5.7 L-7.8,-7.8 M5.7,5.7 L7.8,7.8 M-5.7,5.7 L-7.8,7.8',
  tree: 'M0,-11 L5,-4 H2.5 L8,3 H4 L10,9 H-10 L-4,3 H-8 L-2.5,-4 H-5 Z M0,2 V11 M0,6 L-3,3 M0,7 L3,4',
  play: 'M-7,-10 L10,0 L-7,10 Z',
  gear:
    'M4,0 A4,4 0 1 1 -4,0 A4,4 0 1 1 4,0 M-2,-10.5 H2 L2.8,-7.6 L5.4,-6.1 L8.2,-7 L10.2,-3.5 L8.1,-1.5 V1.5 L10.2,3.5 L8.2,7 L5.4,6.1 L2.8,7.6 L2,10.5 H-2 ' +
    'L-2.8,7.6 L-5.4,6.1 L-8.2,7 L-10.2,3.5 L-8.1,1.5 V-1.5 L-10.2,-3.5 L-8.2,-7 L-5.4,-6.1 L-2.8,-7.6 Z',
};

function drawIcon(name: string, cx: number, cy: number, size: number, color: string): string {
  if (name === 'compass') return compassStar(cx, cy, size * 0.55, color);
  const d = OWN_ICONS[name];
  if (!d) return icon(name, cx, cy, size, color);
  const k = size / 24;
  return `<path d="${d}" transform="translate(${cx} ${cy}) scale(${k})" fill="${name === 'spark' ? '#4a2f7a' : 'none'}" stroke="${color}" stroke-width="${(2.4 / k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function birds(spots: Pt[]): string {
  return spots.map(([x, y]) => `<path d="M${x - 13},${y - 5} Q${x - 5},${y - 6} ${x},${y} Q${x + 5},${y - 8} ${x + 14},${y - 6} L${x + 4},${y + 3} L${x - 3},${y + 3} Z" fill="#4a3040"/>`).join('');
}

// The sunset landscape across the top; the page rises over its lower edge as a dark hill.
function banner(): string {
  const far: Pt[] = [[0, 96], [120, 70], [240, 44], [330, 66], [420, 80], [490, 38], [580, 70], [700, 34], [800, 80], [1250, 80], [1320, 62], [1400, 34], [1500, 66], [1600, 76], [1720, 50], [1860, 76], [2000, 60]];
  return (
    gradientRect('scene-select-banner-sky', 0, 0, STAGE_W, 130, ['#e27aa8', '#f2907c', '#f9b060', '#fbd27a']) +
    cloudBank(360, 30, 150, '#f6b08a', 0.8) + cloudBank(720, 24, 90, '#f6b08a', 0.8) + cloudBank(1400, 26, 130, '#f6a0a0', 0.7) + cloudBank(1640, 60, 120, '#f6b08a', 0.7) +
    `<circle cx="1557" cy="46" r="52" fill="#ffe08a" opacity="0.3"/><circle cx="1557" cy="46" r="33" fill="#fef4b0"/>` +
    `<rect x="1520" y="52" width="72" height="4" rx="2" fill="#f9b060"/>` +
    land(far, 170, '#8a5aa8') +
    land([[0, 110], [200, 84], [330, 60], [460, 96], [640, 72], [760, 100], [1250, 96], [1340, 70], [1460, 100], [1600, 84], [1760, 96], [2000, 84]], 170, '#a070b8') +
    land([[0, 120], [220, 86], [420, 104], [640, 92], [800, 110], [1240, 104], [1400, 112], [1600, 100], [1800, 110], [2000, 96]], 170, '#8f9a3e') +
    land([[180, 130], [340, 104], [520, 124], [700, 110]], 170, '#b9b83a') +
    land([[1300, 130], [1500, 116], [1700, 128], [1900, 112], [2000, 116]], 170, '#b9b83a') +
    ruin(1398, 122, 0.82, '#6a4a8a') +
    ribbon([[1790, 112, 3], [1740, 124, 6], [1690, 134, 9], [1640, 146, 12], [1590, 160, 16]], '#6fd0d6') +
    pineRow([[640, 96, 36], [660, 98, 44], [684, 98, 34], [706, 100, 48], [724, 100, 38], [1290, 104, 30], [1314, 106, 40], [1336, 106, 28], [1500, 120, 22], [1520, 122, 28], [1544, 124, 20]], '#3f6a4a') +
    pineRow([[228, 124, 46], [262, 128, 62], [300, 128, 52], [330, 132, 40], [400, 136, 80], [440, 136, 56], [520, 124, 70], [564, 126, 112], [612, 126, 86]], '#24482c', '#2f5a36') +
    pineRow([[1700, 150, 30], [1736, 156, 24], [1758, 156, 34], [1816, 150, 96], [1850, 152, 124], [1880, 154, 90], [1910, 154, 110], [1944, 156, 146], [1976, 158, 130], [2000, 158, 90]], '#24482c', '#2f5a36') +
    birds([[1667, 22], [1737, 36]]) +
        line([[60, 100], [120, 40], [200, 10]], '#5a3a30', 4) + line([[20, 110], [40, 40], [20, 0]], '#5a3a30', 4) + line([[150, 60], [240, 30]], '#5a3a30', 3) +
    leafMass(40, 20, 60, 30, 201) + leafMass(240, 16, 60, 24, 202) + leafMass(100, 96, 36, 22, 203) + leafMass(210, 64, 40, 20, 204) + leafMass(20, 90, 26, 30, 205) +
    birchTrunk(46, 156, 62, 30, 22) + birchTrunk(128, 150, 150, 0, 20) + birchTrunk(172, 140, 186, 80, 12) +
    land([[0, 158], [200, 146], [450, 128], [700, 116], [1000, 108], [1300, 114], [1500, 134], [1650, 152], [2000, 158]], 200, PAGE)
  );
}

// A gold-framed plate with small notched corners.
function plate(x: number, y: number, w: number, h: number, fill: string, strokeWidth = 3, attrs = ''): string {
  const c = 10;
  const d =
    `M${x + c},${y} H${x + w - c} Q${x + w - c},${y + c} ${x + w},${y + c} V${y + h - c} Q${x + w - c},${y + h - c} ${x + w - c},${y + h} ` +
    `H${x + c} Q${x + c},${y + h - c} ${x},${y + h - c} V${y + c} Q${x + c},${y + c} ${x + c},${y} Z`;
  return `<path d="${d}" fill="${fill}" stroke="${GOLD}" stroke-width="${strokeWidth}" ${attrs}/>`;
}

function smallDiamond(cx: number, cy: number, r: number): string {
  return `<path d="M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z" fill="${PAGE}" stroke="${GOLD}" stroke-width="2.5"/>`;
}

function titlePlaque(): string {
  return (
    `<g data-nav="scene-select">` +
    `<rect x="738" y="13" width="522" height="99" rx="14" fill="#2b2118" stroke="${GOLD}" stroke-width="3.5"/>` +
    `<rect x="746" y="21" width="506" height="83" rx="9" fill="none" stroke="${GOLD}" stroke-width="1" opacity="0.5"/>` +
    smallDiamond(1000, 13, 5) +
    compassStar(820, 62, 44, '#fbe9a0') +
    text(1053, 82, 'Runewright', { size: 61, anchor: 'middle', fill: CREAM }) +
    '</g>'
  );
}

function sceneHeading(): string {
  const y = 158;
  return (
    `<path d="M420,${y} H620 M1365,${y} H1555" stroke="${GOLD}" stroke-width="2.5"/>` +
    smallDiamond(633, y, 9) + smallDiamond(1351, y, 9) +
    text(993, 170, 'SANDBOX SCENE SELECT', { size: 35, anchor: 'middle', fill: CREAM, spacing: 8 })
  );
}

function card(scene: SceneCard, index: number): string {
  const x = COLUMN_X[index % 4];
  const row = ROWS[Math.floor(index / 4)];
  const h = row.bottom - row.top;
  const artH = row.label - row.top - 4;
  const selected = index === SELECTED;
  const clip = `scene-select-clip-${index}`;
  const [iconX, nameX] = LABEL_X[index];
  const midY = (row.label + row.bottom) / 2;
  return (
    `<g${scene.nav ? ` data-nav="${scene.nav}"` : ''}>` +
    (selected ? `<rect x="${x - 3}" y="${row.top - 3}" width="${CARD_W + 6}" height="${h + 6}" rx="14" fill="none" stroke="#ffc94a" stroke-width="9" filter="url(#glow-wide)"/>` : '') +
    `<rect x="${x}" y="${row.top}" width="${CARD_W}" height="${h}" rx="11" fill="${PLATE}"/>` +
    `<defs><clipPath id="${clip}"><rect x="4" y="4" width="${CARD_W - 8}" height="${artH}" rx="7"/></clipPath></defs>` +
    `<g transform="translate(${x} ${row.top})" clip-path="url(#${clip})"><g transform="translate(0 4)">${scene.art()}</g></g>` +
    `<rect x="${x}" y="${row.top}" width="${CARD_W}" height="${h}" rx="11" fill="none" stroke="${selected ? '#ffd76a' : GOLD}" stroke-width="${selected ? 4.5 : 3.5}"/>` +
    plate(x + 5, row.label, CARD_W - 10, row.bottom - row.label - 5, PLATE, 2) +
    drawIcon(scene.icon, x + iconX, midY - 2, 40, scene.iconColor) +
    text(x + nameX, midY + 9, scene.name, { size: 32, fill: CREAM }) +
    '</g>'
  );
}

function badge(): string {
  const laurel = (x: number, dir: number) =>
    `<path d="M${x},752 q${-dir * 12},-14 0,-28 M${x - dir * 5},746 l${-dir * 6},-2 M${x - dir * 6},738 l${-dir * 6},-3 M${x - dir * 4},730 l${-dir * 5},-4" fill="none" stroke="#f6d27a" stroke-width="2.4" stroke-linecap="round"/>`;
  return (
    `<rect x="1622" y="716" width="330" height="45" rx="13" fill="#4a2e16" stroke="${GOLD}" stroke-width="3"/>` +
    laurel(1646, 1) + laurel(1930, -1) +
    text(1789, 746, '200 spells · 5,000 creatures', { size: 21, anchor: 'middle', fill: '#fbe6a8' })
  );
}

const BUTTON_Y = 1010;
const BUTTON_H = 80;
const BUTTONS = [
  { label: 'Spell Book', icon: 'book', nav: 'spell-book', x: 235, w: 376, iconX: 92, textX: 152 },
  { label: 'Rune Canvas', icon: 'layers', nav: 'rune-canvas', x: 642, w: 376, iconX: 78, textX: 133 },
  { label: 'Replays', icon: 'play', nav: 'replay-viewer', x: 1049, w: 331, iconX: 96, textX: 151 },
  { label: 'Debug View', icon: 'gear', nav: 'style-guide', x: 1411, w: 355, iconX: 77, textX: 129 },
];

function bottomButtons(): string {
  const midY = BUTTON_Y + BUTTON_H / 2;
  return (
    `<path d="M30,1053 H182 M1818,1053 H1970" stroke="${GOLD}" stroke-width="2"/>` +
    smallDiamond(194, 1053, 8) + smallDiamond(1806, 1053, 8) +
    BUTTONS.map(
      (b) =>
        `<g data-nav="${b.nav}">` +
        plate(b.x, BUTTON_Y, b.w, BUTTON_H, PLATE, 3) +
        drawIcon(b.icon, b.x + b.iconX, midY + 1, 60, '#f6d27a') +
        text(b.x + b.textX, midY + 13, b.label, { size: 35, fill: CREAM }) +
        '</g>',
    ).join('')
  );
}

export function sceneSelect(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${PAGE}"/>` +
    banner() +
    titlePlaque() +
    sceneHeading() +
    SCENE_CARDS.map(card).join('') +
    badge() +
    bottomButtons()
  );
}
