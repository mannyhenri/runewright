// The spell book: an open parchment book over the dimmed River Valley. Saved spells are listed
// on the left page; the selected spell's diagram, numbers and actions are on the right page.
import {
  UI, PALETTE, STAGE_W, STAGE_H, text, icon, logo, ledger, hotbar, timeControls, diamond, type TextOpts,
} from '@runewright/render';
import { riverValleyScene } from '../scenes/river-valley';
import { diagram, fourStar, hangingDrop, recycleGlyph, paletteGlyph } from './spell-book-glyphs';

const INK = '#3a1d1c';
const PAGE = '#fbeccb';
const PAGE_EDGE = '#f0dcae';
const PAGE_LINE = '#dfc694';
const COVER = '#7a4630';
const COVER_DARK = '#4f2b22';
const DIAGRAM_GOLD = '#c8961e';
const RIBBON = '#a2302f';
const RIBBON_DARK = '#7a2226';
const CYAN = '#22c8dc';

// The design's serif is narrower than the system one: draw text squeezed to this width.
const NARROW = 0.92;
function narrow(x: number, y: number, s: string, o: TextOpts = {}): string {
  return text(Math.round((x / NARROW) * 10) / 10, y, s, { ...o, attrs: `transform="scale(${NARROW} 1)"` });
}

interface SavedSpell {
  name: string;
  diagram: string;
  icon: string;
  iconColor: string;
  amount: string;
  duration: string;
  nameY: number;
  statY: number;
  left: number;
}

// Placeholder spells from the design, until the spells package can list real ones.
const SAVED_SPELLS: SavedSpell[] = [
  { name: 'Gale of Embers', diagram: 'triangle', icon: 'fire', iconColor: '#e2552a', amount: '58', duration: '10 s', nameY: 312, statY: 348, left: 445 },
  { name: 'Rain Bringer', diagram: 'umbrella', icon: 'drop', iconColor: '#6fd0f4', amount: '72', duration: '12 s', nameY: 397, statY: 432, left: 441 },
  { name: 'Frost Ward', diagram: 'cross', icon: 'snow', iconColor: '#2f7fd0', amount: '48', duration: '15 s', nameY: 478, statY: 508, left: 439 },
  { name: 'Mana Wellspring', diagram: 'diamond', icon: 'star', iconColor: '#8a4fd6', amount: '60', duration: '18 s', nameY: 550, statY: 581, left: 437 },
  { name: 'Earthen Mirror', diagram: 'peaks', icon: 'mountain', iconColor: '#6b4a34', amount: '64', duration: '14 s', nameY: 623, statY: 653, left: 434 },
  { name: 'Quench', diagram: 'funnel', icon: 'drop', iconColor: '#2a7fd0', amount: '40', duration: '8 s', nameY: 696, statY: 726, left: 432 },
  { name: 'Wildfire Lure', diagram: 'fork', icon: 'fire', iconColor: '#e2552a', amount: '88', duration: '16 s', nameY: 769, statY: 800, left: 430 },
  { name: 'Still Air', diagram: 'line', icon: 'wind', iconColor: '#2a8fa8', amount: '36', duration: '10 s', nameY: 843, statY: 873, left: 428 },
];
const SELECTED_SPELL = 1;
const ROW_RIGHT = 958;

const FILTERS: Array<{ label: string; x: number; w: number; icon?: string; color: string }> = [
  { label: 'All', x: 485, w: 151, color: UI.glowGold },
  { label: 'Fire', x: 657, w: 155, icon: 'fire', color: '#f26a3c' },
  { label: 'Water', x: 833, w: 156, icon: 'drop', color: '#4fa9f2' },
  { label: 'Wind', x: 1010, w: 155, icon: 'wind', color: '#5fd8d0' },
  { label: 'Earth', x: 1186, w: 155, icon: 'mountain', color: '#e8c070' },
  { label: 'Mana', x: 1362, w: 153, icon: 'star', color: '#b78cf4' },
];

function titlePlate(): string {
  const y0 = 33;
  const y1 = 98;
  const mid = (y0 + y1) / 2;
  const plate = `M772,${y0} H1228 L1258,${mid} L1228,${y1} H772 L742,${mid} Z`;
  const inner = `M777,${y0 + 6} H1223 L1248,${mid} L1223,${y1 - 6} H777 L752,${mid} Z`;
  return (
    `<path d="M698,${mid} H742 M1258,${mid} H1302" stroke="${UI.frame}" stroke-width="2"/>` +
    `<path d="${plate}" fill="${UI.panel}" fill-opacity="0.95" stroke="${UI.frame}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="${inner}" fill="none" stroke="${UI.frame}" stroke-width="1" opacity="0.55"/>` +
    diamond(1000, y0 - 4, 11) + diamond(1000, y1 + 1, 5) +
    fourStar(792, mid, 15, UI.glowGold) + fourStar(1208, mid, 15, UI.glowGold) +
    text(1000, 79, 'THE SPELL BOOK', { size: 38, anchor: 'middle', spacing: 1.5 })
  );
}

function filterTabs(): string {
  const y = 122;
  const h = 50;
  return FILTERS.map((f, i) => {
    const on = i === 0;
    const labelX = f.icon ? f.x + 102 : f.x + f.w / 2;
    return (
      `<rect x="${f.x}" y="${y}" width="${f.w}" height="${h}" rx="13" fill="${on ? '#6a4c1c' : UI.panel}" fill-opacity="${on ? 1 : 0.92}" ` +
      `stroke="${on ? UI.glowGold : f.color}" stroke-width="${on ? 3.2 : 2}" stroke-opacity="${on ? 1 : 0.75}"${on ? ' filter="url(#glow)"' : ''}/>` +
      (on ? `<rect x="${f.x + 5}" y="${y + 5}" width="${f.w - 10}" height="${h - 10}" rx="9" fill="none" stroke="${UI.glowGold}" stroke-width="1" opacity="0.6"/>` : '') +
      (f.icon ? icon(f.icon, f.x + 42, y + h / 2, 32, f.color, { stroke: 2.6 }) : '') +
      narrow(labelX, y + 34, f.label, { size: 25, anchor: 'middle' })
    );
  }).join('');
}

// A gold corner guard. (x, y) is the outer corner; sx and sy point it inward.
function cornerGuard(x: number, y: number, sx: number, sy: number): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">` +
    '<path d="M0,0 H74 L60,14 C40,16 22,30 18,56 L0,72 Z" fill="#f2b53a"/>' +
    '<path d="M0,0 H74 L60,14 H12 V60 L0,72 Z" fill="#ffd978" opacity="0.7"/>' +
    '<path d="M0,0 H74 L60,14 C40,16 22,30 18,56 L0,72 Z" fill="none" stroke="#a8742a" stroke-width="2"/>' +
    '</g>'
  );
}

// The curled ornament inside each page corner.
function pageFlourish(x: number, y: number, sx: number, sy: number): string {
  return (
    `<path transform="translate(${x} ${y}) scale(${sx} ${sy})" d="M0,60 V18 C0,6 6,0 18,0 H70 M10,34 C24,34 34,24 34,10 M10,34 c-8,-8 -4,-18 6,-16" ` +
    `fill="none" stroke="${PAGE_LINE}" stroke-width="3" stroke-linecap="round"/>`
  );
}

function book(): string {
  const leftPage = 'M997,222 C900,188 600,196 356,206 L322,928 C600,922 880,912 997,946 Z';
  const rightPage = 'M1003,222 C1100,188 1400,196 1644,206 L1678,928 C1400,922 1120,912 1003,946 Z';
  const stack = [10, 20, 30].map((d) =>
    `<path d="M${322 - d * 0.4},${928 + d} C600,${922 + d} 880,${912 + d} 1000,${946 + d} C1120,${912 + d} 1400,${922 + d} ${1678 + d * 0.4},${928 + d}" fill="none" stroke="${d === 30 ? '#cdb27e' : PAGE_LINE}" stroke-width="10"/>`).join('');
  return (
    `<ellipse cx="1000" cy="975" rx="720" ry="34" fill="#120c10" opacity="0.5" filter="url(#blur-soft)"/>` +
    `<path d="M338,190 C600,180 900,176 1000,204 C1100,176 1400,180 1662,190 L1700,968 C1400,960 1120,962 1000,978 C880,962 600,960 300,968 Z" fill="${COVER_DARK}"/>` +
    `<path d="M344,196 C600,186 900,182 1000,210 C1100,182 1400,186 1656,196 L1690,956 C1400,950 1120,952 1000,968 C880,952 600,950 310,956 Z" fill="${COVER}"/>` +
    stack +
    `<path d="${leftPage}" fill="${PAGE}"/><path d="${rightPage}" fill="${PAGE}"/>` +
    // Page edges and the shaded gutter either side of the spine.
    `<path d="M356,206 L322,928 L346,926 L378,212 Z M1644,206 L1678,928 L1654,926 L1622,212 Z" fill="${PAGE_EDGE}"/>` +
    `<path d="M997,222 C975,214 955,210 940,208 L940,930 C960,932 980,938 997,946 Z" fill="#e9d3a2" opacity="0.55"/>` +
    `<path d="M1003,222 C1012,218 1022,214 1030,212 L1030,932 C1020,936 1010,940 1003,946 Z" fill="#e9d3a2" opacity="0.7"/>` +
    `<path d="M1000,214 V956" stroke="#b99866" stroke-width="3"/>` +
    pageFlourish(414, 228, 1, 1) + pageFlourish(1586, 228, -1, 1) +
    pageFlourish(386, 912, 1, -1) + pageFlourish(1614, 912, -1, -1) +
    cornerGuard(340, 198, 1, 1) + cornerGuard(1660, 198, -1, 1) +
    cornerGuard(304, 962, 1, -1) + cornerGuard(1696, 962, -1, -1)
  );
}

// A page heading with a tapered rule and a small diamond on each side.
function pageHeading(cx: number, y: number, label: string, half: number, o: TextOpts): string {
  const my = y - (o.size ?? 20) * 0.32;
  const rule = (x: number, dir: number) =>
    `<path d="M${x},${my} L${x + dir * 62},${my - 1.6} L${x + dir * 62},${my + 1.6} Z" fill="#8a5a2a"/>` +
    `<path d="M${x - dir * 2},${my - 6} l6,6 l-6,6 l-6,-6 Z" fill="#8a5a2a"/>`;
  return rule(cx - half, -1) + rule(cx + half, 1) + text(cx, y, label, { anchor: 'middle', fill: INK, ...o });
}

function clockGlyph(cx: number, cy: number, color: string): string {
  return icon('clock', cx, cy, 25, color, { stroke: 2.6 });
}

function spellRow(spell: SavedSpell, selected: boolean): string {
  const top = spell.nameY - 28;
  const bottom = spell.statY + 12;
  const midY = (top + bottom) / 2;
  const ink = selected ? '#fff4dc' : INK;
  const frame = selected
    ? `<path d="M410,${bottom + 6} L436,${midY + 6} L414,${top + 8} L446,${top + 6} L446,${bottom + 4} Z" fill="${RIBBON_DARK}"/>` +
      `<path d="M440,${top} L962,${top - 2} L974,${top + 12} L960,${midY} L974,${bottom - 10} L962,${bottom} L440,${bottom + 2} Z" fill="${RIBBON}"/>`
    : `<rect x="${spell.left}" y="${top}" width="${ROW_RIGHT - spell.left}" height="${bottom - top}" rx="14" fill="#fdf3d8" fill-opacity="0.7" stroke="${PAGE_LINE}" stroke-width="2"/>`;
  const statCy = spell.statY - 9;
  return (
    frame +
    diagram(spell.diagram, 518, midY, selected ? '#fbe6b0' : DIAGRAM_GOLD, selected ? '#fff6dc' : '#f6dc8a') +
    narrow(597, spell.nameY, spell.name, { size: 30, fill: ink, weight: 600 }) +
    icon(spell.icon, 611, statCy, 25, spell.iconColor, { stroke: 2.4, fill: selected ? spell.iconColor : 'none' }) +
    narrow(635, spell.statY, spell.amount, { size: 26, fill: ink }) +
    `<path d="M688,${statCy - 15} V${statCy + 15}" stroke="${selected ? '#d98a80' : PAGE_LINE}" stroke-width="1.5"/>` +
    clockGlyph(729, statCy, ink) +
    narrow(752, spell.statY, spell.duration, { size: 26, fill: ink }) +
    `<path d="M930,${midY - 9} L939,${midY} L930,${midY + 9}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

function leftPage(): string {
  return (
    pageHeading(705, 256, 'SAVED SPELLS', 140, { size: 28, italic: true, spacing: 2.5 }) +
    SAVED_SPELLS.map((s, i) => (i === SELECTED_SPELL ? '' : spellRow(s, false))).join('') +
    spellRow(SAVED_SPELLS[SELECTED_SPELL], true)
  );
}

// The large Rain Bringer diagram: a gold canopy with cyan nodes and three hanging drops.
function rainBringerDiagram(): string {
  const node = (x: number, y: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${CYAN}" stroke="${DIAGRAM_GOLD}" stroke-width="5"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#b8f4fa"/>`;
  const joint = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="7" fill="#f6dc8a" stroke="${DIAGRAM_GOLD}" stroke-width="4"/>`;
  const stems = 'M1301,324 V440 M1240,407 V462 M1364,407 V462';
  return (
    `<path d="${stems}" fill="none" stroke="#8fecf2" stroke-width="16" stroke-linecap="round" opacity="0.5" filter="url(#glow-wide)"/>` +
    `<path d="M1188,393 Q1212,332 1301,324 Q1390,332 1415,393 M1188,393 L1240,407 Q1272,392 1301,388 Q1330,392 1364,407 L1415,393 ${stems}" ` +
    `fill="none" stroke="${DIAGRAM_GOLD}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M1240,436 V462 M1301,420 V440 M1364,436 V462" stroke="${CYAN}" stroke-width="6" stroke-linecap="round"/>` +
    '<g filter="url(#glow)">' +
    hangingDrop(1240, 458, 13, CYAN, '#c8f6fa') + hangingDrop(1301, 434, 13, CYAN, '#c8f6fa') + hangingDrop(1364, 458, 13, CYAN, '#c8f6fa') +
    node(1301, 324, 13) + node(1188, 393, 14) + node(1415, 393, 14) + node(1301, 388, 10) +
    '</g>' +
    joint(1240, 407) + joint(1364, 407) +
    [[1173, 320, 13], [1438, 320, 15], [1125, 362, 11], [1467, 350, 9], [1143, 456, 13], [1447, 456, 15]]
      .map(([x, y, r]) => fourStar(x, y, r, '#e0a422')).join('')
  );
}

function statsBox(): string {
  const x0 = 1043;
  const x1 = 1575;
  const rows = [615, 655, 695, 736];
  const label = (y: number, s: string) => narrow(1126, y + 8, s, { size: 24, fill: INK });
  const value = (y: number, s: string) => narrow(1543, y + 9, s, { size: 27, fill: INK, weight: 600, anchor: 'end' });
  return (
    `<rect x="${x0}" y="592" width="${x1 - x0}" height="170" rx="10" fill="#fdf3d8" fill-opacity="0.6" stroke="#dcb98a" stroke-width="2.4"/>` +
    [x0, x1].map((x) => [592, 762].map((y) => `<circle cx="${x}" cy="${y}" r="5" fill="${PAGE}" stroke="#dcb98a" stroke-width="2"/>`).join('')).join('') +
    rows.slice(0, 3).map((y) => `<path d="M1116,${y + 20} H1555" stroke="#e2c9a0" stroke-width="1.6"/>`).join('') +
    fourStar(1087, rows[0], 15, '#f0c23a', '#a8781a') + label(rows[0], 'Greatest energy moved') + value(rows[0], '1,800') +
    icon('fire', 1087, rows[1], 30, '#e2552a', { stroke: 2.6 }) + label(rows[1], 'Heat') +
    `<path d="M1186,${rows[1]} H1206 M1199,${rows[1] - 6} L1206,${rows[1]} L1199,${rows[1] + 6}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
    icon('drop', 1238, rows[1], 28, '#2a7fd0', { stroke: 2.4 }) + narrow(1265, rows[1] + 8, 'Water', { size: 24, fill: INK }) +
    icon('clock', 1087, rows[2], 30, INK, { stroke: 2.4 }) + label(rows[2], 'Duration') + value(rows[2], '12 s') +
    recycleGlyph(1087, rows[3], INK) + label(rows[3], 'Waste heat') + value(rows[3], '3%')
  );
}

interface ActionOpts {
  fill: string;
  stroke: string;
  nav?: string;
  glow?: boolean;
}

function actionButton(x: number, w: number, o: ActionOpts, inner: string): string {
  const y = 794;
  const h = 82;
  return (
    `<g${o.nav ? ` data-nav="${o.nav}"` : ''}>` +
    `<rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="16" fill="#2a1a18" opacity="0.45"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${o.fill}" stroke="${o.stroke}" stroke-width="3"${o.glow ? ' filter="url(#glow)"' : ''}/>` +
    `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="11" fill="none" stroke="${o.stroke}" stroke-width="1.2" opacity="0.55"/>` +
    inner +
    '</g>'
  );
}

function actions(): string {
  const two = (cx: number, a: string, b: string) =>
    text(cx, 829, a, { size: 23, anchor: 'middle' }) + text(cx, 855, b, { size: 23, anchor: 'middle' });
  return (
    actionButton(1027, 181, { fill: '#4a3626', stroke: '#c79a54', nav: 'rune-canvas' },
      paletteGlyph(1072, 834, '#f0b445', '#4a3626') + two(1150, 'Edit on', 'Canvas')) +
    actionButton(1222, 188, { fill: '#3f2c5e', stroke: '#b497dc' },
      icon('layers', 1266, 834, 46, '#c9a8f8', { stroke: 2.8, glow: true }) + two(1347, 'Assign to', 'slot 3')) +
    actionButton(1425, 167, { fill: '#15595e', stroke: UI.glowTeal, nav: 'gameplay', glow: true },
      fourStar(1472, 832, 17, PALETTE.gold) + fourStar(1455, 848, 8, PALETTE.gold) +
      text(1535, 843, 'Cast', { size: 31, anchor: 'middle' }))
  );
}

function rightPage(): string {
  return (
    pageHeading(1300, 270, 'Rain Bringer', 158, { size: 43, weight: 600 }) +
    rainBringerDiagram() +
    text(1303, 538, 'Draws heat from the air, converts it to water,', { size: 23.5, anchor: 'middle', fill: INK }) +
    text(1303, 567, 'and releases it as a steady, cooling rain.', { size: 23.5, anchor: 'middle', fill: INK }) +
    statsBox() + actions()
  );
}

export function spellBook(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${UI.page}"/>` +
    riverValleyScene() +
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="#1a1016" opacity="0.42"/>` +
    book() + leftPage() + rightPage() +
    titlePlate() + filterTabs() +
    logo(8, 8, 1, { nav: 'scene-select' }) + ledger(1578, 18) + hotbar(1000, 980) + timeControls(20, 1045)
  );
}
