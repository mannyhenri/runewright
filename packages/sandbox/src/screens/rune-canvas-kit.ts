// Pieces shared by the two rune canvas screens: extra rune icons, the glyph ring,
// compass points, glowing links, flourishes and framed buttons.
import { UI, ICON_PATHS, text } from '@runewright/render';

export const GOLD = '#f0b63a';
export const GOLD_BRIGHT = '#ffd35a';
export const TEAL = '#5fe6dc';
export const TEAL_PALE = '#c8fff8';
export const BOARD = '#221b17';

// Forces a label to the width measured from the design, whatever serif the system has.
// 'spacing' keeps the letter shapes and only moves them apart, for tracked-out labels.
export function fit(width: number, adjust: 'spacingAndGlyphs' | 'spacing' = 'spacingAndGlyphs'): string {
  return `textLength="${width}" lengthAdjust="${adjust}"`;
}

// Three small nodes on a ring, joined by the arcs between them.
function triadPath(): string {
  const R = 9;
  const cy = 1.5;
  const gap = 27;
  const node = 3.3;
  const pt = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(Math.cos(a) * R).toFixed(2)},${(cy + Math.sin(a) * R).toFixed(2)}`;
  };
  return [-90, 30, 150]
    .map((d) => {
      const a = (d * Math.PI) / 180;
      const nx = Math.cos(a) * R;
      const ny = cy + Math.sin(a) * R;
      return (
        `M${(nx + node).toFixed(2)},${ny.toFixed(2)} a${node},${node} 0 1 1 ${-2 * node},0 a${node},${node} 0 1 1 ${2 * node},0 ` +
        `M${pt(d + gap)} A${R},${R} 0 0 1 ${pt(d + 120 - gap)}`
      );
    })
    .join(' ');
}

// A pointed leaf from its base to its tip; bulge is how far its sides swell.
function leaf(bx: number, by: number, tx: number, ty: number, bulge: number): string {
  const mx = (bx + tx) / 2;
  const my = (by + ty) / 2;
  const len = Math.hypot(tx - bx, ty - by);
  const nx = (-(ty - by) / len) * bulge;
  const ny = ((tx - bx) / len) * bulge;
  return `M${bx},${by} Q${mx + nx},${my + ny} ${tx},${ty} Q${mx - nx},${my - ny} ${bx},${by} Z`;
}

// One of three stacked sheets; the lower ones show only what the sheet above leaves uncovered.
const sheet = (oy: number, whole: boolean) =>
  whole ? `M0,${oy - 5} L10,${oy} L0,${oy + 5} L-10,${oy} Z` : `M-5,${oy - 2.5} L-10,${oy} L0,${oy + 5} L10,${oy} L5,${oy - 2.5}`;

// A rune icon in a -12 to 12 box. `line` is stroked (and takes the optional fill),
// `solid` is filled with the icon color, `detail` is stroked in the accent color.
interface IconDef {
  line?: string;
  solid?: string;
  detail?: string;
}

const ICONS: Record<string, IconDef> = {
  fire: {
    line:
      'M-0.5,-11.5 C0.5,-7 5,-5 5.6,-0.6 C7,-1.8 7.6,-3.6 7.4,-5.4 C10.8,-1.6 11.4,5.4 7,9 C3.4,11.9 -3.6,11.9 -7.2,9 ' +
      'C-11,5.8 -10.4,0.2 -7.4,-3.4 C-7.4,-1.6 -6.6,-0.2 -5.4,0.6 C-5.8,-4 -2.6,-7.2 -0.5,-11.5 Z',
    detail: 'M-3.6,9.6 C-7,6.6 -5.4,1.8 -1.6,0.6 C3,-0.8 6.4,3.4 4.6,6.8 C3.2,9.4 -0.6,9.2 -1,6.4 C-1.2,4.6 0.8,3.6 2,4.8',
  },
  wind: {
    line:
      'M-10,-4.6 H3.4 C8.2,-4.6 9.4,-10.4 5.4,-10.8 C2.6,-11 2,-7.6 4.6,-7.4 M-6.4,-7.8 H-2.2 C-0.2,-7.8 0,-10.2 -1.8,-10 ' +
      'M-11,-0.6 H8.4 M-8.6,8 C-11.4,5.6 -8.6,2.4 -5.8,3.8 C-3.6,5 -5.6,7.6 -6.8,6.2 ' +
      'M-5.8,3.8 C-1.4,2.2 1,9.8 6,8.8 C10.6,7.8 10.2,2.6 6.6,3 C4,3.4 4.4,6.6 6.6,6.2',
  },
  drop: {
    line: 'M0,-11.5 C2.6,-5.6 8.2,-1.6 8.2,3.6 A8.2,8.2 0 0 1 -8.2,3.6 C-8.2,-1.6 -2.6,-5.6 0,-11.5 Z',
    detail: 'M-3.6,0.8 C-5,3.6 -3.8,6.6 -1.4,7.8 M3.6,0.8 C5,3.6 3.8,6.6 1.4,7.8',
  },
  mountain: {
    line: 'M-12,9.5 L-6.4,-0.6 L-4.2,2 L0.6,-8.6 L3.8,-2.4 L6,-4.4 L12,9.5',
    detail: 'M-0.6,-1.6 L0.8,1.2 M2.6,0.4 L1.8,2.4 M-5.6,4.4 L-4.6,6',
  },
  leaf: {
    line: 'M-6,11.5 C-4,4 0,-3 6.4,-9',
    solid:
      leaf(5.2, -7.6, 10.8, -12.2, 2.6) + ' ' + leaf(2.4, -4.6, 10.6, -3.6, 2.7) + ' ' + leaf(1.6, -3.8, 0.4, -11.6, 2.6) + ' ' +
      leaf(-1.4, 1, 7.6, 3.4, 2.8) + ' ' + leaf(-2.2, 2.2, -8.4, -4.8, 2.8) + ' ' + leaf(-4.4, 6.6, -11.4, 4.4, 2.4),
  },
  bolt: { line: 'M-1.6,-11.5 H6.4 L2,-3 H8 L-5.4,11.5 L-2.2,1.4 H-7.2 Z' },
  waves: { line: 'M-10.5,-7 q5.25,-4.6 10.5,0 t10.5,0 M-10.5,0 q5.25,-4.6 10.5,0 t10.5,0 M-10.5,7 q5.25,-4.6 10.5,0 t10.5,0' },
  chevrons: { line: 'M-10,-9.5 L-0.5,0 L-10,9.5 M0.5,-9.5 L10,0 L0.5,9.5' },
  rings: {
    line: 'M11,0 A11,11 0 1 1 -11,0 A11,11 0 1 1 11,0 M6.2,0 A6.2,6.2 0 1 1 -6.2,0 A6.2,6.2 0 1 1 6.2,0',
    solid: 'M2.2,0 A2.2,2.2 0 1 1 -2.2,0 A2.2,2.2 0 1 1 2.2,0 Z',
  },
  spark: { line: 'M0,-12 L2.4,-2.4 L12,0 L2.4,2.4 L0,12 L-2.4,2.4 L-12,0 L-2.4,-2.4 Z' },
  rhombus: { line: 'M0,-11.5 L9,0 L0,11.5 L-9,0 Z' },
  spiral: {
    line:
      'M0.6,0.6 A2.6,2.6 0 1 1 2.8,-2.4 A5.8,5.8 0 1 1 -5.4,-2.6 M-8.6,-5.4 A10.4,10.4 0 0 1 8.4,-6.2 ' +
      'M10.2,-1.4 A10.4,10.4 0 0 1 1.6,10.2 M-2.6,10 A10.4,10.4 0 0 1 -10.2,1',
  },
  target: {
    line:
      'M8,0 A8,8 0 1 1 -8,0 A8,8 0 1 1 8,0 M0,-12 V-4.6 M0,4.6 V12 M-12,0 H-4.6 M4.6,0 H12 ' +
      'M1.7,0 A1.7,1.7 0 1 1 -1.7,0 A1.7,1.7 0 1 1 1.7,0',
  },
  burst: {
    line: 'M4.6,-4.6 L8,-8 M-4.6,-4.6 L-8,-8 M4.6,4.6 L8,8 M-4.6,4.6 L-8,8',
    solid: 'M0,-12.5 L2.4,-2.4 L12.5,0 L2.4,2.4 L0,12.5 L-2.4,2.4 L-12.5,0 L-2.4,-2.4 Z',
  },
  impact: {
    line: 'M0,-12 V4 M-3.4,0.4 L0,5 L3.4,0.4 M-8,-4.6 L-5.8,3 M-8.6,0.6 L-5.6,3.8 L-3.6,0.4 M8,-4.6 L5.8,3 M8.6,0.6 L5.6,3.8 L3.6,0.4',
    solid: 'M-9.6,11 Q-6.2,8 -2.8,11 Z M2.8,11 Q6.2,8 9.6,11 Z',
  },
  expand: {
    line: 'M-3.4,-3.4 L-10,-10 M3.4,-3.4 L10,-10 M-3.4,3.4 L-10,10 M3.4,3.4 L10,10',
    solid: 'M-11,-11 H-5 L-11,-5 Z M11,-11 H5 L11,-5 Z M-11,11 H-5 L-11,5 Z M11,11 H5 L11,5 Z',
  },
  shield: { line: 'M-9.4,-8.4 Q-4,-7.4 0,-10.6 Q4,-7.4 9.4,-8.4 C9.6,1.6 6.2,7.4 0,11.5 C-6.2,7.4 -9.6,1.6 -9.4,-8.4 Z' },
  hexagon: { line: 'M0,-11.5 L10,-5.75 V5.75 L0,11.5 L-10,5.75 V-5.75 Z' },
  layers: { line: `${sheet(-6, true)} ${sheet(0, false)} ${sheet(6, false)}` },
  triad: { line: triadPath() },
  ward: {
    line: 'M5.6,0 A5.6,5.6 0 1 1 -5.6,0 A5.6,5.6 0 1 1 5.6,0 M5.2,-5.2 L7,-7 M-5.2,-5.2 L-7,-7 M5.2,5.2 L7,7 M-5.2,5.2 L-7,7',
    solid: 'M0,-12.5 L1.7,-1.7 L12.5,0 L1.7,1.7 L0,12.5 L-1.7,1.7 L-12.5,0 L-1.7,-1.7 Z',
  },
  refresh: { line: 'M8.4,-1 A8.5,8.5 0 0 0 -7,-4.6 M-8.4,1 A8.5,8.5 0 0 0 7,4.6 M-8,-10 L-7,-4.4 L-1.6,-5.6 M8,10 L7,4.4 L1.6,5.6' },
  back: { line: 'M9,0 H-8 M-2,-6 L-8,0 L-2,6' },
  forward: { line: 'M-11,0 H9 M4,-5 L10,0 L4,5' },
  play: { solid: 'M-7,-9 L9,0 L-7,9 Z' },
  pause: { line: 'M-4,-7 V7 M4,-7 V7' },
  alert: { line: 'M0,-7 V2 M0,6.5 V7' },
};

export interface RuneIconOpts {
  stroke?: number;
  glow?: boolean;
  fill?: string;
  accent?: string;
  opacity?: number;
}

// One of the rune icons above, or failing that a kit icon, centered at (cx, cy), `size` across.
export function runeIcon(name: string, cx: number, cy: number, size: number, color: string, o: RuneIconOpts = {}): string {
  const def: IconDef | undefined = ICONS[name] ?? (ICON_PATHS[name] ? { line: ICON_PATHS[name] } : undefined);
  if (!def) throw new Error(`unknown rune icon ${name}`);
  const k = size / 24;
  const sw = ((o.stroke ?? 2.6) / k).toFixed(2);
  const part = (d: string, fill: string, stroke: string) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (
    `<g transform="translate(${cx} ${cy}) scale(${k})"` +
    (o.glow ? ' filter="url(#glow)"' : '') +
    (o.opacity !== undefined ? ` opacity="${o.opacity}"` : '') +
    '>' +
    (def.line ? part(def.line, o.fill ?? 'none', color) : '') +
    (def.solid ? part(def.solid, color, color) : '') +
    (def.detail ? part(def.detail, 'none', o.accent ?? color) : '') +
    '</g>'
  );
}

// Angular rune letters for the ring, each in a box 8 wide and 12 tall.
const GLYPHS = [
  'M-4,-6 V6 M-4,-6 H4 M-4,0 H4 V6 H-4',
  'M-4,-6 H4 V6 H-4 Z M-4,0 H4 M0,0 V6',
  'M-4,6 V-6 L4,-2 L-4,1 L4,6',
  'M0,-6 V6 M-4,-6 H4 M-4,1 H4 M-4,1 V6',
  'M-4,-6 H4 M0,-6 V6 M-4,6 H4 M-4,0 H0 M4,-6 V-2',
  'M-4,6 L0,-6 L4,6 M-2.4,1 H2.4 M-4,-6 H-1 M1,-6 H4',
  'M-4,-6 H4 V-1 H-4 V6 H4 M0,-1 V3',
  'M-4,-6 V6 M-4,-6 L4,-3 M-4,-1 L4,2 M4,2 V6',
  'M-4,-6 L4,6 M4,-6 L-4,6 M-4,-6 H4',
  'M-4,-6 V6 H4 V-6 M-4,0 H4 M0,-6 V0',
  'M0,-6 V6 M0,-6 L4,-2 L0,1 M-4,-3 L0,0 M-4,6 H4',
  'M-4,-6 H4 L-4,6 H4 M-2,0 H2',
];

// `count` rune letters around (cx, cy) at radius r, from a0 to a1 degrees
// (0 is right, 90 is down), each standing with its head outward.
export function glyphArc(cx: number, cy: number, r: number, a0: number, a1: number, count: number, seed: number, color: string, scale = 1.3): string {
  let s = '';
  for (let i = 0; i < count; i++) {
    const deg = count === 1 ? a0 : a0 + ((a1 - a0) * i) / (count - 1);
    const a = (deg * Math.PI) / 180;
    const d = GLYPHS[(seed * 7 + i * 5 + ((i * i) % 3)) % GLYPHS.length];
    s +=
      `<path d="${d}" transform="translate(${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}) ` +
      `rotate(${(deg + 90).toFixed(1)}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${(1.8 / scale).toFixed(2)}" ` +
      'stroke-linecap="square" stroke-linejoin="miter"/>';
  }
  return `<g filter="url(#glow)">${s}</g>`;
}

export interface CompassOpts {
  out: number; // center to the outward tip
  half: number; // half the width at the waist
  inn: number; // center to the inward tip
  spike?: number; // length of the needle beyond the inward tip
  bead?: boolean; // a small diamond between the body and the needle
  gem?: boolean; // gold facets inside instead of line ornaments
  fill?: string;
}

// A star-diamond marker on the ring: straight outward edges, hollowed inward edges and
// a needle toward the center. (cx, cy) is its waist; deg turns it (0 points up, 90 right).
export function compassPoint(cx: number, cy: number, deg: number, o: CompassOpts): string {
  const { out, half, inn } = o;
  const spike = o.spike ?? 0;
  const body = `M0,${-out} L${half},0 Q${half * 0.22},${inn * 0.2} 0,${inn} Q${-half * 0.22},${inn * 0.2} ${-half},0 Z`;
  const beadEnd = inn + 13;
  const needleFrom = o.bead ? beadEnd - 3 : inn - 4;
  const needle =
    (o.bead ? `<path d="M0,${inn + 1} L5,${inn + 7} L0,${beadEnd} L-5,${inn + 7} Z" fill="${GOLD}"/>` : '') +
    (spike ? `<path d="M-2.4,${needleFrom} L0,${inn + spike} L2.4,${needleFrom} Z" fill="${GOLD}"/>` : '');
  const s = half * 0.3;
  const sy = -out * 0.2;
  const ornament = o.gem
    ? `<path d="M0,${-out * 0.6} L${half * 0.48},0 L0,${inn * 0.52} L${-half * 0.48},0 Z" fill="${GOLD}"/>` +
      `<path d="M0,${-out * 0.6} V${inn * 0.52} M${-half * 0.48},0 H${half * 0.48}" stroke="${o.fill ?? BOARD}" stroke-width="1.4"/>`
    : `<path d="M0,${sy - s * 1.5} L${s * 0.3},${sy - s * 0.3} L${s},${sy} L${s * 0.3},${sy + s * 0.3} L0,${sy + s * 1.5} L${-s * 0.3},${sy + s * 0.3} L${-s},${sy} L${-s * 0.3},${sy - s * 0.3} Z" fill="${GOLD_BRIGHT}"/>` +
      `<path d="M0,${-out * 0.78} V${sy - s * 1.9} M0,${inn * 0.22} l${s * 0.55},${s * 0.7} l${-s * 0.55},${s * 0.7} l${-s * 0.55},${-s * 0.7} Z" fill="none" stroke="${GOLD_BRIGHT}" stroke-width="1.6" stroke-linejoin="round"/>`;
  return (
    `<g transform="translate(${cx} ${cy}) rotate(${deg})" filter="url(#glow)">` + needle +
    `<path d="${body}" fill="${o.fill ?? BOARD}" stroke="${GOLD}" stroke-width="3.6" stroke-linejoin="round"/>` +
    ornament + '</g>'
  );
}

// A crescent moon of radius r whose horns open to the left.
export function crescent(cx: number, cy: number, r: number, color: string): string {
  const hx = (-0.574 * r).toFixed(2);
  const hy = (0.819 * r).toFixed(2);
  const ri = (0.84 * r).toFixed(2);
  return (
    `<path d="M${hx},-${hy} A${r},${r} 0 1 1 ${hx},${hy} A${ri},${ri} 0 1 0 ${hx},-${hy} Z" transform="translate(${cx} ${cy})" ` +
    `fill="${color}" filter="url(#glow)"/>`
  );
}

// An outlined four-point star with hollowed sides, r from center to tip.
export function hollowStar(cx: number, cy: number, r: number, color: string, width: number): string {
  const c = r * 0.14;
  return (
    `<path d="M0,${-r} Q${c},${-c} ${r},0 Q${c},${c} 0,${r} Q${-c},${c} ${-r},0 Q${-c},${-c} 0,${-r} Z" transform="translate(${cx} ${cy})" ` +
    `fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" filter="url(#glow)"/>`
  );
}

export interface LinkOpts {
  width?: number;
  dash?: string;
  dots?: boolean;
}

// A glowing link between two points: a colored halo, a pale core and end beads.
export function glowLink(x1: number, y1: number, x2: number, y2: number, color: string, core: string, o: LinkOpts = {}): string {
  const w = o.width ?? 7;
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : '';
  const line = (c: string, sw: number, extra = '') =>
    `<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="${sw}" stroke-linecap="${o.dash ? 'butt' : 'round'}"${dash}${extra}/>`;
  const bead = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${w * 0.85}" fill="${core}" stroke="${color}" stroke-width="1.5"/>`;
  return (
    '<g filter="url(#glow)">' + line(color, w) + line(core, w * 0.45) +
    (o.dots === false ? '' : bead(x1, y1) + bead(x2, y2)) +
    '</g>'
  );
}

// The ornament beside a heading. `tip` is the end nearest the label and dir is the
// way the rule runs away from it. 'diamond' tapers off from a small hollow diamond;
// 'arrow' is a solid dart that points back at the label.
export function flourish(tip: number, y: number, dir: 1 | -1, len: number, kind: 'diamond' | 'arrow', color: string = GOLD): string {
  if (kind === 'arrow') {
    const far = tip + dir * len;
    return (
      `<path d="M${far},${y} L${tip + dir * 12},${y - 1.6} L${tip + dir * 12},${y + 1.6} Z" fill="${color}" stroke="${color}" stroke-width="1.2"/>` +
      `<path d="M${tip},${y} L${tip + dir * 16},${y - 5.5} L${tip + dir * 11},${y} L${tip + dir * 16},${y + 5.5} Z" fill="${color}"/>`
    );
  }
  const d = 6;
  return (
    `<path d="M${tip},${y} l${dir * d},${-d} l${dir * d},${d} l${-dir * d},${d} Z" fill="none" stroke="${color}" stroke-width="1.8"/>` +
    `<path d="M${tip + dir * len},${y} L${tip + dir * (2 * d + 3)},${y - 2} L${tip + dir * (2 * d + 3)},${y + 2} Z" fill="${color}" stroke="${color}" stroke-width="0.8"/>`
  );
}

// A centered heading with a flourish each side. halfWidth is half the label's drawn width.
export function flourishHeading(cx: number, y: number, label: string, size: number, halfWidth: number, len: number, kind: 'diamond' | 'arrow'): string {
  const my = y - size * 0.34;
  return (
    flourish(cx - halfWidth - 14, my, -1, len, kind) + flourish(cx + halfWidth + 14, my, 1, len, kind) +
    text(cx, y, label, { size, anchor: 'middle', fill: UI.cream, attrs: fit(halfWidth * 2) })
  );
}

// A frame whose corners are scooped inward, as on the full-screen composer panels.
export function scoopedFrame(x: number, y: number, w: number, h: number, n: number, attrs: string): string {
  const x1 = x + w;
  const y1 = y + h;
  return (
    `<path d="M${x + n},${y} H${x1 - n} A${n},${n} 0 0 0 ${x1},${y + n} V${y1 - n} A${n},${n} 0 0 0 ${x1 - n},${y1} ` +
    `H${x + n} A${n},${n} 0 0 0 ${x},${y1 - n} V${y + n} A${n},${n} 0 0 0 ${x + n},${y} Z" ${attrs}/>`
  );
}

export interface ComposerButtonOpts {
  variant?: 'default' | 'primary' | 'disabled';
  size?: number;
  icon?: string;
  iconX?: number;
  iconSize?: number;
  labelX?: number;
  labelW?: number;
  nav?: string;
}

// A double-framed composer button. labelX is the label's center; iconX the icon's.
export function composerButton(x: number, y: number, w: number, h: number, label: string, o: ComposerButtonOpts = {}): string {
  const v = o.variant ?? 'default';
  const fill = v === 'primary' ? '#245018' : v === 'disabled' ? '#2b2a2a' : '#241d16';
  const stroke = v === 'primary' ? '#6fe07a' : v === 'disabled' ? '#6c6a66' : GOLD;
  const ink = v === 'disabled' ? '#8d8a84' : UI.cream;
  const size = o.size ?? 28;
  const cy = y + h / 2;
  return (
    `<g${o.nav ? ` data-nav="${o.nav}"` : ''}>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="3.2"${v === 'disabled' ? '' : ' filter="url(#glow)"'}/>` +
    `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="8" fill="none" stroke="${stroke}" stroke-width="1" opacity="0.55"/>` +
    (o.icon ? runeIcon(o.icon, o.iconX ?? x + 40, cy, o.iconSize ?? size * 1.15, ink, { stroke: 3 }) : '') +
    text(o.labelX ?? x + w / 2, cy + size * 0.35, label, { size, anchor: 'middle', fill: ink, attrs: o.labelW ? fit(o.labelW) : 'letter-spacing="1"' }) +
    '</g>'
  );
}
