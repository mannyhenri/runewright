// The visual style guide sheet: element samples, living things, runes, spell shapes, UI,
// palette, stroke weights and type.
import {
  UI, PALETTE, PALETTE_ORDER, STROKE, STAGE_W, STAGE_H,
  text, compassStar,
} from '@runewright/render';
import { livingThing, type LivingKind, type LivingState } from './style-guide-living';
import { runeGlyph } from './style-guide-runes';
import { earthSample, waterSample, windSample, fireSample, manaSample, spellShapes } from './style-guide-samples';

const GOLD = UI.frame;
const TEXT_GOLD = '#f0c463';

// A single gold line frame with concave notched corners. `gap` leaves the top edge open
// between two x positions (for a title that sits on the line).
function frame(x: number, y: number, w: number, h: number, o: { notch?: number; width?: number; gap?: [number, number]; fill?: string } = {}): string {
  const n = o.notch ?? 11;
  const r = x + w;
  const b = y + h;
  const top = o.gap ? `M${x + n},${y} H${o.gap[0]} M${o.gap[1]},${y} H${r - n}` : `M${x + n},${y} H${r - n}`;
  const d =
    `${top} A${n},${n} 0 0 0 ${r},${y + n} V${b - n} A${n},${n} 0 0 0 ${r - n},${b} ` +
    `H${x + n} A${n},${n} 0 0 0 ${x},${b - n} V${y + n} A${n},${n} 0 0 0 ${x + n},${y}`;
  return `<path d="${d}" fill="${o.fill ?? 'none'}" stroke="${GOLD}" stroke-width="${o.width ?? 2.6}" stroke-linecap="round"/>`;
}

// The inward-pointing arrows either side of a section heading whose label is `width` wide.
function headingArrows(cx: number, y: number, width: number, size: number, arrow: number): string {
  const my = y - size * 0.34;
  const side = (dir: number) => {
    const tip = cx + dir * (width / 2 + 18);
    const tail = tip + dir * arrow;
    return (
      `<path d="M${tail},${my} L${tail - dir * 8},${my - 1.6} L${tip + dir * 8},${my - 1} L${tip + dir * 8},${my + 1} L${tail - dir * 8},${my + 1.6} Z" fill="${GOLD}"/>` +
      `<path d="M${tip},${my} L${tip + dir * 12},${my - 4.5} L${tip + dir * 9},${my} L${tip + dir * 12},${my + 4.5} Z" fill="${GOLD}"/>`
    );
  };
  return side(-1) + side(1);
}

// A section heading. `width` is the label's drawn width, so the arrows sit where the
// design has them.
function heading(cx: number, y: number, label: string, width: number, size = 30, arrow = 58): string {
  return (
    headingArrows(cx, y, width, size, arrow) +
    text(cx, y, label, { size, anchor: 'middle', weight: 600, attrs: `textLength="${width}" lengthAdjust="spacingAndGlyphs"` })
  );
}

// The Runewright badge in the sheet's gold lettering. `textWidth` is the wordmark's width.
function badge(x: number, y: number, w: number, h: number, size: number, textWidth: number, nav?: string): string {
  const star = h * 0.42;
  const starX = x + h * 0.68 + (w - h * 4.4) * 0.2;
  return (
    `<g${nav ? ` data-nav="${nav}"` : ''}>` +
    frame(x, y, w, h, { notch: 9, fill: UI.panel }) +
    frame(x + 5, y + 5, w - 10, h - 10, { notch: 6, width: 1.1 }) +
    compassStar(starX, y + h / 2, star, TEXT_GOLD) +
    text(starX + star + 6 + h * 0.12, y + h / 2 + size * 0.3, 'Runewright', { size, fill: TEXT_GOLD, attrs: `textLength="${textWidth}" lengthAdjust="spacingAndGlyphs"` }) +
    '</g>'
  );
}

function title(): string {
  const rule = (x0: number, x1: number, dx: number) =>
    `<path d="M${x0},40 H${x1}" stroke="${GOLD}" stroke-width="2.4"/>` +
    `<path d="M${dx - 9},40 L${dx},35 L${dx + 9},40 L${dx},45 Z" fill="${UI.page}" stroke="${GOLD}" stroke-width="2"/>`;
  return (
    rule(656, 822, 680) + rule(1178, 1346, 1322) +
    badge(822, 9, 356, 61, 46, 222, 'scene-select') +
    text(1005, 101, 'VISUAL STYLE GUIDE', { size: 25, anchor: 'middle', fill: TEXT_GOLD, attrs: 'textLength="320" lengthAdjust="spacing"' })
  );
}

function caption(x: number, y: number, lines: string[], anchor: 'start' | 'middle'): string {
  return lines.map((line, i) => text(x, y + i * 22, line, { size: 19.5, italic: true, anchor, spacing: 0.9 })).join('');
}

function elements(): string {
  return (
    frame(12, 101, 1976, 255, { gap: [830, 1180] }) +
    heading(237, 138, 'EARTH', 102) + earthSample() +
    caption(117, 300, ['Stacked contour terraces', 'in warm greens and ochres', 'with flat long shadows.'], 'start') +
    heading(649, 138, 'WATER', 108) + waterSample() +
    caption(636, 300, ['Layered translucent blue shapes', 'with white ripple strokes.'], 'middle') +
    heading(1054, 138, 'WIND', 86) + windSample() +
    caption(1031, 295, ['Smooth curved strokes', 'of three weights', '(thick, medium, thin).'], 'middle') +
    heading(1429, 138, 'FIRE', 66) + fireSample() +
    caption(1408, 299, ['Overlapping flat flame tongues', 'in red, orange, and gold', 'with pale-yellow core.'], 'middle') +
    heading(1804, 138, 'MANA', 94) + manaSample() +
    caption(1793, 307, ['Translucent violet veil shapes', 'with circle motes.'], 'middle')
  );
}

const STATES: Array<{ state: LivingState; label: string; x: number; w: number }> = [
  { state: 'thriving', label: 'THRIVING', x: 243, w: 129 },
  { state: 'wilting', label: 'WILTING', x: 446, w: 119 },
  { state: 'burning', label: 'BURNING', x: 633, w: 121 },
  { state: 'frozen', label: 'FROZEN', x: 805, w: 109 },
  { state: 'fleeing', label: 'FLEEING', x: 988, w: 113 },
];

// Each row: its label baseline, the ground line of its drawings, the arrow line, and the
// x of each of its five drawings.
const KINDS: Array<{ kind: LivingKind; label: string; labelY: number; ground: number; arrowY: number; xs: number[] }> = [
  { kind: 'tree', label: 'TREE', labelY: 520, ground: 570, arrowY: 520, xs: [242, 438, 625, 797, 975] },
  { kind: 'grass', label: 'GRASS', labelY: 615, ground: 628, arrowY: 610, xs: [235, 443, 627, 803, 985] },
  { kind: 'deer', label: 'DEER', labelY: 693, ground: 735, arrowY: 686, xs: [240, 445, 622, 793, 992] },
  { kind: 'rabbit', label: 'RABBIT', labelY: 779, ground: 806, arrowY: 774, xs: [230, 440, 615, 793, 985] },
  { kind: 'bird', label: 'BIRD', labelY: 861, ground: 888, arrowY: 854, xs: [228, 437, 628, 795, 990] },
];
const ARROW_XS = [350, 537, 713, 891];

const stepArrow = (x: number, y: number) =>
  `<path d="M${x - 11},${y} H${x + 6}" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>` +
  `<path d="M${x + 12},${y} L${x + 2},${y - 5.5} L${x + 4.5},${y} L${x + 2},${y + 5.5} Z" fill="${GOLD}"/>`;

function livingThings(): string {
  let s = frame(12, 373, 1071, 538) + heading(605, 403, 'LIVING THINGS', 226);
  for (const c of STATES) {
    s += frame(c.x - c.w / 2, 421, c.w, 27, { notch: 5, width: 1.8, fill: UI.panel }) +
      text(c.x, 440.5, c.label, { size: 17, anchor: 'middle', spacing: 0.4 });
  }
  for (const row of KINDS) {
    s += text(57, row.labelY, row.label, { size: 21, weight: 600 });
    s += ARROW_XS.map((x) => stepArrow(x, row.arrowY)).join('');
    STATES.forEach((c, i) => { s += livingThing(row.kind, c.state, row.xs[i], row.ground); });
  }
  return s;
}

const RUNE_XS = [1185, 1287, 1391, 1496, 1604, 1709, 1811, 1915];

function runes(): string {
  let s = frame(1098, 373, 890, 149) + heading(1544, 402, 'RUNES', 98);
  RUNE_XS.forEach((x, i) => {
    s += runeGlyph(i, x, 445) + text(x, 505, String(i + 1), { size: 23, anchor: 'middle' });
  });
  return s;
}

function shapes(): string {
  return frame(1098, 540, 890, 225) + heading(1543, 570, 'SPELL SHAPES', 208) + spellShapes();
}

function uiSamples(): string {
  const barX = 1665;
  const barW = 230;
  return (
    '<defs><linearGradient id="style-guide-fire-bar" x1="0" x2="1" y1="0" y2="0">' +
    `<stop offset="0" stop-color="#e8525a"/><stop offset="0.55" stop-color="${PALETTE.apricot}"/><stop offset="1" stop-color="${PALETTE.gold}"/></linearGradient></defs>` +
    frame(1098, 781, 890, 130) + heading(1549, 810, 'UI', 32) +
    badge(1125, 826, 247, 56, 33, 156) +
    `<g data-nav="gameplay">` +
    frame(1410, 830, 153, 48, { notch: 8, fill: '#4a3a22' }) + frame(1415, 835, 143, 38, { notch: 5, width: 1 }) +
    text(1487, 862, 'CAST', { size: 24, anchor: 'middle', weight: 600, spacing: 0.5 }) +
    '</g>' +
    frame(1600, 826, 368, 56, { notch: 8, width: 1.8, fill: UI.panel }) +
    runeGlyph(0, 1635, 854, 0.62, '#f9a03a') +
    `<rect x="${barX}" y="845" width="${barW}" height="20" rx="10" fill="${UI.barTrack}" stroke="#6b5c50" stroke-width="1.4"/>` +
    `<rect x="${barX}" y="845" width="${barW * 0.72}" height="20" rx="10" fill="url(#style-guide-fire-bar)"/>` +
    text(1908, 863, '72%', { size: 25 })
  );
}

const SWATCH = { x: 36, y: 986, w: 61, h: 56, pitch: 64.73 };
const PALETTE_LABELS: Record<string, string[]> = { paleYellow: ['PALE', 'YELLOW'] };

function palette(): string {
  let s = heading(181, 963, 'PALETTE (16)', 172, 26, 50);
  PALETTE_ORDER.forEach((name, i) => {
    const x = SWATCH.x + i * SWATCH.pitch;
    s += `<rect x="${x.toFixed(1)}" y="${SWATCH.y}" width="${SWATCH.w}" height="${SWATCH.h}" fill="${PALETTE[name]}"/>`;
    (PALETTE_LABELS[name] ?? [name.toUpperCase()]).forEach((line, k) => {
      s += text(x + SWATCH.w / 2, 1064 + k * 17, line, { size: 12.5, anchor: 'middle' });
    });
  });
  return s;
}

function strokeWeights(): string {
  const rows: Array<[string, number, number]> = [
    [`THICK (${STROKE.thick} px)`, STROKE.thick, 997],
    [`MEDIUM (${STROKE.medium} px)`, STROKE.medium, 1030],
    [`THIN (${STROKE.thin} px)`, STROKE.thin, 1063],
  ];
  return (
    heading(1285, 963, 'STROKE WEIGHTS', 218, 25, 50) +
    rows.map(([label, w, y]) =>
      `<path d="M1130,${y} H1280" stroke="${UI.cream}" stroke-width="${w}" stroke-linecap="round"/>` +
      text(1320, y + 6, label, { size: 19 })).join('')
  );
}

function typeSample(): string {
  return (
    // The heading is two colors, so its text is written out here.
    headingArrows(1679, 963, 158, 25, 62) +
    `<text x="1601" y="963" font-size="25" font-weight="600" fill="${UI.cream}" textLength="158" lengthAdjust="spacingAndGlyphs">TYPE <tspan fill="${TEXT_GOLD}">(SERIF)</tspan></text>` +
    text(1500, 1052, 'Aa', { size: 92 }) +
    text(1626, 1003, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', { size: 19.5, attrs: 'textLength="333" lengthAdjust="spacingAndGlyphs"' }) +
    text(1626, 1031, 'abcdefghijklmnopqrstuvwxyz', { size: 21, attrs: 'textLength="304" lengthAdjust="spacingAndGlyphs"' }) +
    text(1626, 1060, '0123456789', { size: 21, spacing: 1 }) +
    text(1762, 1060, '. , ! ? – — : ; ( )', { size: 21 })
  );
}

function reference(): string {
  const divider = (x: number) => `<path d="M${x},957 V1076" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>`;
  return frame(12, 928, 1976, 179) + palette() + divider(1092) + strokeWeights() + divider(1474) + typeSample();
}

export function styleGuide(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${UI.page}"/>` +
    title() + elements() + livingThings() + runes() + shapes() + uiSamples() + reference()
  );
}
