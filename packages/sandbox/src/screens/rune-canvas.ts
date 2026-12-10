// The rune canvas as a modal over the dimmed valley, holding a valid spell.
import { UI, STAGE_W, STAGE_H, logo, ledger, hotbar, timeControls, text, diamond } from '@runewright/render';
import { riverValleyScene } from '../scenes/river-valley';
import { emberGalePreview } from '../scenes/rune-canvas-previews';
import {
  GOLD, GOLD_BRIGHT, TEAL, TEAL_PALE, BOARD,
  fit, runeIcon, glyphArc, compassPoint, crescent, glowLink, flourish, flourishHeading, composerButton,
} from './rune-canvas-kit';

const MODAL = { x: 186, y: 99, w: 1631, h: 882 };
const PALETTE_BOX = { x: 213, y: 181, w: 418, h: 700 };
const SPELL_BOX = { x: 1333, y: 189, w: 462, h: 680 };
const RING = { cx: 986, cy: 496, outer: 306, inner: 255, glyphs: 281 };
const NODE_R = 43;
const PANEL_FILL = '#1d160e';

const CORNER_R = 34;

// Two leaf loops of scrollwork tied by a bead, in one corner of the modal.
function cornerScroll(cx: number, cy: number, sx: number, sy: number): string {
  const loop = (along: boolean) => {
    const p = (u: number, v: number) => (along ? `${cx + sx * u},${cy + sy * v}` : `${cx + sx * v},${cy + sy * u}`);
    return `M${p(17, 9)} Q${p(34, -6)} ${p(54, 0)} Q${p(36, 13)} ${p(17, 9)} Z`;
  };
  return (
    `<path d="${loop(true)} ${loop(false)}" fill="${BOARD}" stroke="${GOLD}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<circle cx="${cx + sx * 12.5}" cy="${cy + sy * 12.5}" r="4" fill="${BOARD}" stroke="${GOLD}" stroke-width="2.4"/>`
  );
}

function modalFrame(): string {
  const { x, y, w, h } = MODAL;
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${CORNER_R}" fill="${BOARD}" stroke="${GOLD}" stroke-width="4.5" filter="url(#glow)"/>` +
    cornerScroll(x, y, 1, 1) + cornerScroll(x + w, y, -1, 1) + cornerScroll(x, y + h, 1, -1) + cornerScroll(x + w, y + h, -1, -1) +
    diamond(1000, y, 15, GOLD) + diamond(1000, y + h, 15, GOLD)
  );
}

function titleBlock(): string {
  return (
    flourish(752, 141, -1, 96, 'diamond') + flourish(1246, 141, 1, 96, 'diamond') +
    text(1001, 153, 'THE RUNE CANVAS', { size: 43, anchor: 'middle', attrs: fit(427) }) +
    text(1001, 181, 'SPELL COMPOSER', { size: 19, anchor: 'middle', fill: '#d8a85a', attrs: fit(248, 'spacing') }) +
    `<path d="M650,194 H1330" stroke="${GOLD}" stroke-width="1" opacity="0.18"/>` +
    '<g data-nav="gameplay">' +
    `<rect x="1725" y="112" width="55" height="51" rx="9" fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="2.6"/>` +
    runeIcon('close', 1752.5, 137.5, 34, UI.cream, { stroke: 3.4 }) +
    '</g>'
  );
}

const GROUPS: Array<{ label: string; labelY: number; rowY: number; half: number; icons: string[] }> = [
  { label: 'SOURCE', labelY: 264, rowY: 318, half: 50, icons: ['fire', 'drop', 'mountain', 'leaf'] },
  { label: 'TRANSFER', labelY: 393, rowY: 446, half: 63, icons: ['wind', 'bolt', 'waves', 'chevrons'] },
  { label: 'SHAPE', labelY: 521, rowY: 573, half: 41, icons: ['rings', 'spark', 'rhombus', 'spiral'] },
  { label: 'TARGET', labelY: 648, rowY: 700, half: 48, icons: ['target', 'burst', 'impact', 'expand'] },
  { label: 'WARD', labelY: 775, rowY: 826, half: 38, icons: ['shield', 'hexagon', 'layers', 'triad'] },
];
const TILE = { w: 80, h: 76, x0: 282, step: 95 };

function palette(): string {
  const { x, y, w, h } = PALETTE_BOX;
  let s =
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="2.6"/>` +
    `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="10" fill="none" stroke="${GOLD}" stroke-width="1" opacity="0.5"/>` +
    text(424, 213, 'RUNE PALETTE', { size: 25, anchor: 'middle', attrs: fit(205) }) +
    `<path d="M234,231 H612" stroke="${GOLD}" stroke-width="1.6"/>`;
  for (const grp of GROUPS) {
    s += flourishHeading(422, grp.labelY, grp.label, 23, grp.half, 78, 'diamond');
    grp.icons.forEach((name, i) => {
      const cx = TILE.x0 + i * TILE.step;
      s +=
        `<rect x="${cx - TILE.w / 2}" y="${grp.rowY - TILE.h / 2}" width="${TILE.w}" height="${TILE.h}" rx="13" fill="#241a0c" stroke="${GOLD}" stroke-width="1.8"/>` +
        runeIcon(name, cx, grp.rowY, 52, GOLD_BRIGHT, { stroke: 3, glow: true });
    });
  }
  return s;
}

const FIRE_LOOK = { fill: '#b3300a', accent: '#ffe24a' };
const NODES: Record<string, { x: number; y: number; icon: string; color: string; fill: string; look?: { fill: string; accent: string } }> = {
  fire: { x: 986, y: 338, icon: 'fire', color: '#ffae1e', fill: '#3a1608', look: FIRE_LOOK },
  wind: { x: 801, y: 490, icon: 'wind', color: '#b9fff6', fill: '#0c4a52' },
  layers: { x: 1161, y: 489, icon: 'layers', color: '#ead6ff', fill: '#33205e' },
  bolt: { x: 986, y: 495, icon: 'bolt', color: GOLD_BRIGHT, fill: '#231a0b' },
  aim: { x: 941, y: 671, icon: 'target', color: GOLD_BRIGHT, fill: '#231a0b' },
};
const GHOST = { x: 1079, y: 657, r: 17 };
const DRAGGED = { x: 1210, y: 714, r: 45 };

// A link between two nodes, trimmed to start and end on their rims.
function nodeLink(a: { x: number; y: number }, b: { x: number; y: number }, ra: number, rb: number, color: string, core: string, dash?: string): string {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const p = (v: number) => Number(v.toFixed(1));
  return glowLink(p(a.x + ux * ra), p(a.y + uy * ra), p(b.x - ux * rb), p(b.y - uy * rb), color, core, dash ? { dash, width: 4, dots: false } : {});
}

function ring(): string {
  const { cx, cy, outer, inner, glyphs } = RING;
  const tealRing = (r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#2f8f8a" stroke-width="2" opacity="0.75"/>`;
  const rim = NODE_R + 4;
  const links =
    nodeLink(NODES.fire, NODES.wind, rim, rim, GOLD_BRIGHT, '#fff0b0') +
    nodeLink(NODES.fire, NODES.bolt, rim, rim, GOLD_BRIGHT, '#fff0b0') +
    nodeLink(NODES.fire, NODES.layers, rim, rim, GOLD_BRIGHT, '#fff0b0') +
    nodeLink(NODES.wind, NODES.bolt, rim, rim, TEAL, TEAL_PALE) +
    nodeLink(NODES.bolt, NODES.layers, rim, rim, TEAL, TEAL_PALE) +
    nodeLink(NODES.wind, NODES.aim, rim, rim, TEAL, TEAL_PALE) +
    nodeLink(NODES.bolt, NODES.aim, rim, rim, TEAL, TEAL_PALE) +
    nodeLink(NODES.aim, GHOST, rim, GHOST.r, TEAL, TEAL_PALE, '11 7') +
    nodeLink(GHOST, DRAGGED, GHOST.r, DRAGGED.r, TEAL, TEAL_PALE, '11 7');
  const nodes = Object.values(NODES)
    .map((n) =>
      `<circle cx="${n.x}" cy="${n.y}" r="${NODE_R}" fill="${n.fill}" stroke="${GOLD}" stroke-width="5" filter="url(#glow)"/>` +
      runeIcon(n.icon, n.x, n.y, 52, n.color, { stroke: 3.2, glow: true, ...n.look }))
    .join('');
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6 + 0.26;
    const r0 = DRAGGED.r + 14;
    const r1 = DRAGGED.r + 30;
    return `M${(DRAGGED.x + Math.cos(a) * r0).toFixed(1)},${(DRAGGED.y + Math.sin(a) * r0).toFixed(1)} L${(DRAGGED.x + Math.cos(a) * r1).toFixed(1)},${(DRAGGED.y + Math.sin(a) * r1).toFixed(1)}`;
  }).join(' ');
  const dragged =
    `<circle cx="${DRAGGED.x}" cy="${DRAGGED.y}" r="${DRAGGED.r + 26}" fill="${TEAL}" opacity="0.32" filter="url(#blur-soft)"/>` +
    `<path d="${rays}" stroke="${TEAL}" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>` +
    `<circle cx="${DRAGGED.x}" cy="${DRAGGED.y}" r="${DRAGGED.r}" fill="#0c5058" stroke="${TEAL_PALE}" stroke-width="5.5" filter="url(#glow-wide)"/>` +
    runeIcon('wind', DRAGGED.x, DRAGGED.y, 52, TEAL_PALE, { stroke: 3.2, glow: true }) +
    // the pointer holding the rune
    `<path d="M1234,734 L1238,781 L1249,770 L1260,786 L1269,780 L1259,765 L1274,761 Z" fill="${UI.cream}" stroke="${UI.inkText}" stroke-width="3" stroke-linejoin="round"/>`;
  const side = { out: 42, half: 24, inn: 27, spike: 62, bead: true, gem: true };
  // the moon at the foot of the ring: a star needle above, a horned dart below
  const foot =
    '<g filter="url(#glow)">' +
    `<path d="M${cx - 2},760 L${cx},724 L${cx + 2},760 L${cx + 9},763 L${cx},772 L${cx - 9},763 Z" fill="${GOLD}"/>` +
    `<path d="M${cx - 30},795 Q${cx - 31},808 ${cx - 23},812 L${cx},856 L${cx + 23},812 Q${cx + 31},808 ${cx + 30},795 M${cx - 23},812 Q${cx},828 ${cx + 23},812" ` +
    `fill="none" stroke="${GOLD}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="M${cx - 11},823 L${cx},850 L${cx + 11},823 Q${cx},828 ${cx - 11},823 Z" fill="${GOLD_BRIGHT}"/>` +
    `<path d="M${cx},826 V846" stroke="${BOARD}" stroke-width="1.6"/>` +
    '</g>' +
    crescent(cx + 2, 791, 17, GOLD_BRIGHT);
  return (
    `<circle cx="${cx}" cy="${cy}" r="${outer}" fill="#1c1a14" stroke="${GOLD}" stroke-width="3.6" filter="url(#glow)"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="#1e211b" stroke="${GOLD}" stroke-width="2.4"/>` +
    tealRing(206) + tealRing(150) + tealRing(94) + tealRing(56) +
    glyphArc(cx, cy, glyphs, 194, 250, 9, 1, GOLD_BRIGHT) +
    glyphArc(cx, cy, glyphs, 289, 347, 9, 2, GOLD_BRIGHT) +
    glyphArc(cx, cy, glyphs, 12, 27, 3, 3, GOLD_BRIGHT) +
    glyphArc(cx, cy, glyphs, 111, 165, 9, 4, GOLD_BRIGHT) +
    glyphArc(cx, cy, glyphs, 66, 72, 2, 5, GOLD_BRIGHT) +
    compassPoint(cx, 234, 0, { out: 42, half: 29, inn: 28, spike: 58, bead: true, gem: true }) +
    compassPoint(694, cy, 270, side) + compassPoint(2 * cx - 694, cy, 90, side) +
    foot +
    links + nodes +
    `<circle cx="${GHOST.x}" cy="${GHOST.y}" r="${GHOST.r}" fill="#14201e" stroke="${TEAL_PALE}" stroke-width="3" stroke-dasharray="7 5" filter="url(#glow)"/>` +
    dragged
  );
}

function spellPanel(): string {
  const { x, y, w, h } = SPELL_BOX;
  const rule = (ry: number) => `<path d="M1357,${ry} H1776" stroke="${GOLD}" stroke-width="1" opacity="0.3"/>`;
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="2.6"/>` +
    `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="10" fill="none" stroke="${GOLD}" stroke-width="1" opacity="0.5"/>` +
    '<rect x="1356" y="206" width="420" height="56" rx="11" fill="#245018" stroke="#74e07e" stroke-width="3" filter="url(#glow)"/>' +
    '<circle cx="1458" cy="234" r="22" fill="none" stroke="#8cf09a" stroke-width="3.4"/>' +
    runeIcon('check', 1458, 235, 26, '#b6ffc0', { stroke: 4 }) +
    text(1505, 245, 'VALID SPELL', { size: 31, attrs: fit(200) }) +
    text(1357, 309, 'Greatest energy moved', { size: 25, attrs: fit(247) }) +
    text(1773, 311, '2,400', { size: 32, anchor: 'end', fill: GOLD_BRIGHT }) +
    text(1357, 367, 'Flow', { size: 25 }) +
    `<rect x="1463" y="333" width="313" height="50" rx="12" fill="#231a10" stroke="${GOLD}" stroke-width="1.6"/>` +
    runeIcon('fire', 1497, 358, 36, '#ffae1e', { stroke: 2.6, glow: true, ...FIRE_LOOK }) +
    text(1525, 366, 'Heat', { size: 24 }) +
    runeIcon('forward', 1607, 358, 30, UI.cream, { stroke: 2.6 }) +
    runeIcon('wind', 1660, 358, 40, '#8ff0e6', { stroke: 2.6, glow: true }) +
    text(1690, 366, 'Motion', { size: 24 }) +
    rule(397) +
    text(1357, 431, 'Duration', { size: 25 }) +
    text(1773, 432, '6.0 s', { size: 31, anchor: 'end', fill: GOLD_BRIGHT }) +
    rule(454) +
    flourishHeading(1569, 491, 'LIVE PREVIEW', 25, 95, 62, 'diamond') +
    emberGalePreview(1356, 508, 420, 342) +
    `<rect x="1356" y="508" width="420" height="342" rx="12" fill="none" stroke="${GOLD}" stroke-width="2.4"/>`
  );
}

function bottomRow(): string {
  return (
    text(242, 936, 'Name', { size: 27 }) +
    `<rect x="333" y="900" width="488" height="52" rx="12" fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="2.4"/>` +
    text(358, 937, 'Gale of Embers', { size: 32, attrs: fit(217) }) +
    runeIcon('pencil', 790, 926, 30, GOLD_BRIGHT, { stroke: 2.6, fill: GOLD }) +
    composerButton(862, 896, 374, 56, 'SAVE TO SPELL BOOK', { size: 25, icon: 'book', iconX: 910, iconSize: 42, labelX: 1082, labelW: 264, nav: 'spell-book' }) +
    composerButton(1265, 896, 265, 56, 'CAST', { variant: 'primary', size: 33, icon: 'play', iconX: 1349, iconSize: 30, labelX: 1428, labelW: 86, nav: 'gameplay' }) +
    composerButton(1560, 896, 225, 56, 'CLEAR', { size: 26, icon: 'refresh', iconX: 1619, iconSize: 38, labelX: 1703, labelW: 89 })
  );
}

// The design's kingfisher perches further right than the valley scene's own bird, so
// the scene's bird is painted out in the dimmed water and rock colors and a new one drawn.
function perchedKingfisher(): string {
  return (
    '<path d="M1794,928 H1838 V990 L1794,984 Z" fill="#163f3f"/>' +
    '<path d="M1768,979 L1858,991 V1010 H1768 Z" fill="#543d33"/>' +
    '<path d="M1884,988 L1924,1020 L1916,1022 L1872,996 Z" fill="#17497c"/>' +
    '<path d="M1860,958 C1848,972 1852,996 1872,1000 C1886,1000 1890,990 1886,978 C1880,966 1870,958 1860,958 Z" fill="#b96d1a"/>' +
    '<path d="M1862,956 C1876,956 1892,972 1900,996 C1890,994 1878,986 1870,974 Z" fill="#174a80"/>' +
    '<path d="M1856,946 C1862,938 1876,940 1880,952 C1880,960 1872,964 1862,962 C1856,958 1854,952 1856,946 Z" fill="#1a5088"/>' +
    '<path d="M1856,954 C1862,956 1868,958 1870,962 C1864,964 1858,962 1856,958 Z" fill="#e6e0d2"/>' +
    '<path d="M1858,950 L1876,954 L1862,956 Z" fill="#b8531c"/>' +
    '<path d="M1857,949 L1840,946 L1857,953 Z" fill="#2a2118"/>' +
    '<circle cx="1862" cy="949" r="1.6" fill="#0c0a08"/>' +
    '<path d="M1866,999 V1005 M1874,1000 V1006" stroke="#2a2118" stroke-width="1.6"/>'
  );
}

export function runeCanvas(): string {
  return (
    riverValleyScene() +
    ledger(1575, 18) +
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="#020100" opacity="0.6"/>` +
    perchedKingfisher() +
    modalFrame() + titleBlock() + palette() + ring() + spellPanel() + bottomRow() +
    logo(8, 8, 1, { nav: 'scene-select' }) + hotbar(1000, 984, 2) + timeControls(20, 1046)
  );
}
