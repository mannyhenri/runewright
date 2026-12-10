// The full-screen rune canvas holding a spell that cannot be cast, with its one problem explained.
import { STAGE_W, STAGE_H, logo, text, diamond } from '@runewright/render';
import { riverValleyScene } from '../scenes/river-valley';
import { pausedPreview } from '../scenes/rune-canvas-previews';
import {
  GOLD, GOLD_BRIGHT, TEAL, TEAL_PALE,
  fit, runeIcon, glyphArc, compassPoint, crescent, hollowStar, glowLink, flourish, flourishHeading, scoopedFrame, composerButton,
} from './rune-canvas-kit';

const RED = '#ef4a4a';
const PANEL_FILL = '#211e1a';
const RING = { cx: 886, cy: 538, outer: 355, band: 303, inner: 273, glyphs: 329 };
const POINT_FILL = 'rgba(122, 80, 12, 0.38)';
const NODE = 108;
const DIM = { color: '#0b0911', opacity: 0.8 };

// The scene's own spell circle is not in this design: a soft patch of meadow hides it.
const SPELL_COVER = '<ellipse cx="757" cy="716" rx="430" ry="230" fill="#566a2c" filter="url(#blur-soft)"/>';

// The valley behind the composer, dimmed until only dark shapes remain.
function backdrop(): string {
  return riverValleyScene() + SPELL_COVER + `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${DIM.color}" opacity="${DIM.opacity}"/>`;
}

function titlePill(): string {
  return (
    `<rect x="652" y="27" width="698" height="76" rx="38" fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="4" filter="url(#glow)"/>` +
    flourish(752, 64, -1, 66, 'arrow') + flourish(1248, 64, 1, 66, 'arrow') +
    text(1001, 79, 'THE RUNE CANVAS', { size: 41, anchor: 'middle', attrs: fit(431) })
  );
}

// A panel frame with scooped corners, a thin inner line and a small diamond on top.
function composerPanel(x: number, y: number, w: number, h: number): string {
  return (
    scoopedFrame(x, y, w, h, 12, `fill="${PANEL_FILL}" stroke="${GOLD}" stroke-width="4" filter="url(#glow)"`) +
    scoopedFrame(x + 9, y + 9, w - 18, h - 18, 8, `fill="none" stroke="${GOLD}" stroke-width="1.2" opacity="0.55"`) +
    diamond(x + w / 2, y, 7, GOLD)
  );
}

interface RuneLook {
  icon: string;
  color: string;
  fill?: string;
  accent?: string;
}

const LOOKS: Record<string, RuneLook> = {
  heat: { icon: 'fire', color: '#ffae1e', fill: '#b3300a', accent: '#ffe24a' },
  motion: { icon: 'wind', color: '#d4fffa' },
  pressure: { icon: 'layers', color: '#f1e6ff' },
  flow: { icon: 'drop', color: '#eef6ff', fill: '#2a6ee0', accent: '#cfe4ff' },
  earth: { icon: 'mountain', color: '#f6dc8e', fill: '#8a651a' },
  growth: { icon: 'leaf', color: '#93e25c' },
  spark: { icon: 'bolt', color: '#ffd22e' },
  ward: { icon: 'ward', color: '#f3e6ff' },
};

function lookIcon(look: RuneLook, cx: number, cy: number, size: number, stroke: number): string {
  return runeIcon(look.icon, cx, cy, size, look.color, { stroke, glow: true, fill: look.fill, accent: look.accent });
}

// Tile and name positions are per row: the design's list leans slightly to the right.
const RUNES: Array<{ name: string; kind: string; look: RuneLook; tint: string; y: number; tileX: number; nameX: number }> = [
  { name: 'Heat', kind: 'SOURCE', look: LOOKS.heat, tint: '#ff5a1e', y: 272, tileX: 107, nameX: 215 },
  { name: 'Motion', kind: 'SOURCE', look: LOOKS.motion, tint: '#19a9a4', y: 369, tileX: 108, nameX: 223 },
  { name: 'Pressure', kind: 'TRANSFER', look: LOOKS.pressure, tint: '#7a44d8', y: 468, tileX: 108, nameX: 224 },
  { name: 'Flow', kind: 'TRANSFER', look: LOOKS.flow, tint: '#1e56c8', y: 560, tileX: 109, nameX: 226 },
  { name: 'Earth', kind: 'HOLD', look: LOOKS.earth, tint: '#8a6a22', y: 652, tileX: 109, nameX: 228 },
  { name: 'Growth', kind: 'HOLD', look: LOOKS.growth, tint: '#3f9a2a', y: 743, tileX: 110, nameX: 230 },
  { name: 'Spark', kind: 'SOURCE', look: LOOKS.spark, tint: '#b88a10', y: 834, tileX: 110, nameX: 231 },
  { name: 'Ward', kind: 'HOLD', look: LOOKS.ward, tint: '#7a3af0', y: 926, tileX: 110, nameX: 233 },
];
const SELECTED_RUNE = 'Motion';
const TILE = { w: 90, h: 72 };

function palette(): string {
  let rows = '';
  for (const r of RUNES) {
    const cx = r.tileX + TILE.w / 2;
    if (r.name === SELECTED_RUNE) {
      rows += `<rect x="94" y="${r.y - 44}" width="317" height="88" rx="16" fill="#322a1a" stroke="${GOLD_BRIGHT}" stroke-width="4.5" filter="url(#glow-wide)"/>`;
    }
    rows +=
      `<rect x="${r.tileX}" y="${r.y - TILE.h / 2}" width="${TILE.w}" height="${TILE.h}" rx="13" fill="#15110e" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.85"/>` +
      `<ellipse cx="${cx}" cy="${r.y}" rx="38" ry="29" fill="${r.tint}" opacity="0.5" filter="url(#blur-soft)"/>` +
      lookIcon(r.look, cx, r.y, 52, 3) +
      text(r.nameX, r.y - 6, r.name, { size: 30, fill: '#f6f0e2' }) +
      text(r.nameX + 2, r.y + 24, r.kind, { size: 20, spacing: 4.4, fill: '#bdb6a6' });
  }
  return (
    composerPanel(57, 146, 386, 856) +
    flourishHeading(255, 193, 'RUNE PALETTE', 27, 102, 46, 'arrow') +
    `<rect x="84" y="219" width="338" height="765" rx="14" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity="0.8"/>` +
    rows
  );
}

const NODES = {
  wind: { x: 886, y: 349, look: LOOKS.motion, color: '#5fe6dc', core: '#d6fff9', fill: '#0d3a3e' },
  layers: { x: 699, y: 539, look: LOOKS.pressure, color: '#b070f0', core: '#f0e2ff', fill: '#2e1c52' },
  water: { x: 886, y: 729, look: LOOKS.flow, color: '#58c8ff', core: '#d8f4ff', fill: '#0e1c38' },
  ward: { x: 1076, y: 539, look: LOOKS.ward, color: '#ff4f7a', core: '#ffe0ea', fill: '#33195a' },
} as const;

function squareNode(n: (typeof NODES)[keyof typeof NODES]): string {
  const box = (stroke: string, sw: number, extra = '') =>
    `<rect x="${n.x - NODE / 2}" y="${n.y - NODE / 2}" width="${NODE}" height="${NODE}" rx="22" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
  return box(n.color, 9, `fill="${n.fill}" filter="url(#glow-wide)"`) + box(n.core, 4, 'fill="none"') + lookIcon(n.look, n.x, n.y, 64, 3.6);
}

// The moon diamond at the foot of the ring, with a needle toward the center.
function moonPoint(cx: number, cy: number): string {
  return (
    '<g filter="url(#glow)">' +
    `<path d="M${cx - 2.6},${cy - 40} L${cx},${cy - 78} L${cx + 2.6},${cy - 40} Z" fill="${GOLD}"/>` +
    `<path d="M${cx},${cy - 46} Q${cx + 9},${cy - 12} ${cx + 36},${cy} Q${cx + 12},${cy + 22} ${cx},${cy + 55} Q${cx - 12},${cy + 22} ${cx - 36},${cy} Q${cx - 9},${cy - 12} ${cx},${cy - 46} Z" ` +
    `fill="${POINT_FILL}" stroke="${GOLD}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M${cx},${cy - 36} V${cy - 26} M${cx - 3.5},${cy - 29} L${cx},${cy - 24} L${cx + 3.5},${cy - 29} M${cx},${cy + 40} V${cy + 28} M${cx - 3},${cy + 31} L${cx},${cy + 26} L${cx + 3},${cy + 31}" ` +
    `fill="none" stroke="${GOLD_BRIGHT}" stroke-width="2" stroke-linecap="round"/>` +
    '</g>' +
    crescent(cx + 2, cy, 14, '#fffaf0')
  );
}

function ring(): string {
  const { cx, cy, outer, band, inner, glyphs } = RING;
  const circle = (r: number, width: number, fill = 'none') =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${GOLD}" stroke-width="${width}"/>`;
  const k = Math.SQRT1_2 * inner;
  const spokes =
    `<path d="M${cx - outer},${cy} H${cx + outer} M${cx},${cy - outer} V${cy + outer} ` +
    `M${cx - k},${cy - k} L${cx + k},${cy + k} M${cx - k},${cy + k} L${cx + k},${cy - k}" stroke="${GOLD}" stroke-width="1.4" opacity="0.6"/>`;
  const corner = NODE / 2 - 4;
  const link = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, core: string, dash?: string) => {
    const sx = Math.sign(b.x - a.x) * corner;
    const sy = Math.sign(b.y - a.y) * corner;
    return glowLink(a.x + sx, a.y + sy, b.x - sx, b.y - sy, color, core, { width: 8, dots: false, dash });
  };
  const letters = (a0: number, a1: number, count: number, seed: number) => glyphArc(cx, cy, glyphs, a0, a1, count, seed, GOLD_BRIGHT, 1.8);
  return (
    `<circle cx="${cx}" cy="${cy}" r="${outer}" fill="#14120f" fill-opacity="0.35" stroke="${GOLD}" stroke-width="4" filter="url(#glow)"/>` +
    circle(band, 2.4) + `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="#14120f" fill-opacity="0.45" stroke="${GOLD}" stroke-width="1.6"/>` +
    spokes + circle(200, 1.4) + circle(72, 2, '#1b1a15') +
    hollowStar(cx, cy, 33, GOLD_BRIGHT, 2.6) +
    letters(197, 257, 8, 1) + letters(283, 299, 3, 2) + letters(338, 346, 2, 3) + letters(17, 52, 5, 4) +
    letters(61, 69, 2, 5) + letters(105, 117, 3, 6) + letters(127, 164, 6, 7) +
    compassPoint(cx, 186, 0, { out: 46, half: 32, inn: 44, spike: 36, fill: POINT_FILL }) +
    compassPoint(546, cy, 270, { out: 71, half: 43, inn: 60, fill: POINT_FILL }) +
    compassPoint(1226, cy, 90, { out: 71, half: 43, inn: 60, fill: POINT_FILL }) +
    moonPoint(cx, 892) +
    link(NODES.wind, NODES.layers, TEAL, TEAL_PALE) +
    link(NODES.layers, NODES.water, TEAL, TEAL_PALE) +
    link(NODES.water, NODES.ward, TEAL, TEAL_PALE) +
    link(NODES.wind, NODES.ward, RED, '#ff7272', '24 14') +
    Object.values(NODES).map(squareNode).join('') +
    // the problem badge on the ward
    '<g filter="url(#glow)">' +
    `<path d="M1108,457 L1140,489 L1108,521 L1076,489 Z" fill="#d93232" stroke="#ff7a6a" stroke-width="3" stroke-linejoin="round"/>` +
    runeIcon('alert', 1108, 489, 44, '#fff4e8', { stroke: 5 }) +
    '</g>'
  );
}

// Each line with the width it has in the design.
const TIP_LINES: Array<[string, number]> = [
  ['A Ward can’t take energy', 300], ['from a Transfer — it only', 297],
  ['holds what a Source gives it.', 321], ['Join it to a Source.', 218],
];

function tooltip(): string {
  return (
    `<path d="M1080,222 H1420 A16,16 0 0 1 1436,238 V372 A16,16 0 0 1 1420,388 H1176 L1125,456 L1132,388 H1080 ` +
    `A16,16 0 0 1 1064,372 V238 A16,16 0 0 1 1080,222 Z" fill="#1c1a19" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round" filter="url(#glow)"/>` +
    TIP_LINES.map(([line, w], i) => text(1099, 264 + i * 33.4, line, { size: 27, attrs: fit(w) })).join('')
  );
}

const LEDGER_ROWS: Array<{ label: string; icon: string; color: string; fill: number; y: number }> = [
  { label: 'Heat', icon: 'fire', color: '#ff9a2a', fill: 0.4, y: 328 },
  { label: 'Pressure', icon: 'layers', color: '#b78cf4', fill: 0.4, y: 371 },
  { label: 'Motion', icon: 'wind', color: '#63d8dc', fill: 0.51, y: 414 },
  { label: 'Mana', icon: 'star', color: '#c9a2f6', fill: 0.34, y: 457 },
];
const BAR = { x: 1651, w: 233, h: 16 };

// The ledger with no reading: icons stay lit, bars and values go grey.
function greyLedger(): string {
  const rows = LEDGER_ROWS.map((r) =>
    runeIcon(r.icon, 1517, r.y, 36, r.color, { stroke: 2.6, glow: true }) +
    text(1554, r.y + 8, r.label, { size: 23 }) +
    `<rect x="${BAR.x}" y="${r.y - BAR.h / 2}" width="${BAR.w}" height="${BAR.h}" rx="${BAR.h / 2}" fill="#262524" stroke="#55534f" stroke-width="1.6"/>` +
    `<rect x="${BAR.x + 2}" y="${r.y - BAR.h / 2 + 2}" width="${BAR.w * r.fill}" height="${BAR.h - 4}" rx="${BAR.h / 2 - 2}" fill="#6c6b69"/>` +
    text(1952, r.y + 8, '—%', { size: 24, anchor: 'end', fill: '#9c978c' })).join('');
  return (
    flourishHeading(1722, 287, 'ENERGY LEDGER', 27, 118, 62, 'arrow') +
    rows +
    `<path d="M1497,490 H1950" stroke="${GOLD}" stroke-width="1.2" opacity="0.45"/>` +
    '<circle cx="1564" cy="517" r="16" fill="none" stroke="#a5a199" stroke-width="2.6"/>' +
    runeIcon('close', 1564, 517, 15, '#a5a199', { stroke: 2.8 }) +
    text(1598, 525, 'TOTAL CONSTANT', { size: 21, fill: '#a5a199', attrs: fit(200) }) +
    runeIcon('check', 1818, 517, 15, '#c8c3b8', { stroke: 3 }) +
    text(1857, 525, '(—%)', { size: 23, fill: '#a5a199' }) +
    `<path d="M1485,536 Q1485,548 1500,548 H1945 Q1960,548 1960,536" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity="0.8"/>`
  );
}

function statusPanel(): string {
  return (
    composerPanel(1465, 146, 513, 846) +
    '<g filter="url(#glow)">' +
    `<rect x="1520" y="171" width="440" height="62" rx="10" fill="#4a1c1e" stroke="${RED}" stroke-width="2.6"/>` +
    `<path d="M1520,168 L1554,202 L1520,236 L1486,202 Z" fill="#3a1618" stroke="${RED}" stroke-width="3.4" stroke-linejoin="round"/>` +
    runeIcon('alert', 1520, 202, 42, '#ff6a6a', { stroke: 4.6 }) +
    '</g>' +
    text(1570, 214, 'Not castable — 1 problem', { size: 35, fill: '#f77676', attrs: fit(378) }) +
    greyLedger() +
    flourishHeading(1719, 590, 'LIVE PREVIEW', 27, 105, 62, 'arrow') +
    pausedPreview(1485, 610, 475, 350) +
    `<rect x="1485" y="610" width="475" height="350" rx="12" fill="none" stroke="#b9a981" stroke-width="1.6"/>` +
    '<circle cx="1722" cy="744" r="31" fill="#2c2c2f" fill-opacity="0.6" stroke="#b4b2ae" stroke-width="3.4"/>' +
    runeIcon('pause', 1722, 744, 40, '#b4b2ae', { stroke: 5.5 }) +
    text(1724, 810, 'Preview paused', { size: 27, anchor: 'middle', fill: '#b4b2ae' })
  );
}

function buttons(): string {
  return (
    composerButton(505, 1000, 270, 74, 'CLEAR', { size: 28, icon: 'back', iconX: 578, iconSize: 28, labelX: 662, labelW: 90, nav: 'rune-canvas' }) +
    composerButton(803, 1000, 313, 74, 'SHUFFLE', { size: 28, icon: 'refresh', iconX: 888, iconSize: 44, labelX: 996, labelW: 120 }) +
    composerButton(1144, 1000, 302, 74, 'CAST', { variant: 'disabled', size: 28, icon: 'play', iconX: 1246, iconSize: 30, labelX: 1329, labelW: 75 })
  );
}

export function runeCanvasError(): string {
  return (
    backdrop() + titlePill() + palette() + ring() + tooltip() + statusPanel() + buttons() +
    logo(8, 8, 1, { nav: 'scene-select' })
  );
}
