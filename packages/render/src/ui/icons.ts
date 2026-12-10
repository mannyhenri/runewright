// Icons, each drawn in a box from -12 to 12 around its center. ICON_PATHS holds the
// single-line form of every icon; the eight rune icons also have a layered form with
// fills and highlights, which icon() draws unless the caller asks for a flat fill.
import { STROKE } from './tokens';

const FIRE_BODY =
  'M-1,-12 C0,-7.5 4.2,-5.8 4.8,-1.8 C6.4,-3.4 6.6,-5.8 6,-8.2 C9,-4.4 10,-0.4 9.6,3.4 ' +
  'C9,8.6 5,12 0,12 C-5.4,12 -9.6,8.4 -9.6,3.4 C-9.6,0 -7.6,-2 -6.6,-5.6 C-5.8,-3.6 -5.2,-2.6 -4,-2 C-4.4,-6 -3,-9.6 -1,-12 Z';
const FIRE_CURL =
  'M-5,5.6 C-5,1.8 -1.8,-0.6 1.6,0 C4.8,0.6 6.2,3.2 5.6,5.8 C5,8.2 2.6,9.2 0.8,8.2 C-0.8,7.2 -0.6,5 1,4.6 C2,4.4 2.7,5.1 2.5,6';
const FIRE_TONGUES = 'M-5.4,2.4 C-5.6,-1 -3,-3.4 -2.2,-7 M2.4,-0.4 C3.4,-2.8 2.6,-5.6 0.8,-8';
const WIND_LINES =
  'M-10,-4.2 H0.6 C3.8,-4.2 4.8,-8.4 1.8,-8.8 C0.4,-9 -0.4,-7.5 0.7,-6.7 ' +
  'M-11,0.2 H6 C10.6,0.2 12.2,-4 10.6,-7 C9,-10 4.4,-9.5 4.7,-6.5 C4.9,-4.4 8,-4.5 8,-6.6 ' +
  'M-10.2,8.6 C-9.4,3.6 -4,3 -1,5.4 C2,7.8 6,8.4 8,6.4 C10,4.4 8.6,2.2 6.6,3.2 ' +
  'M-2.4,8.2 C-4.6,6.4 -7,8.6 -5.2,10 C-3.8,11 -1.8,9.8 -2.4,8.2';
const LAYER_TOP = 'M0,-11.5 L11,-6 L0,-0.5 L-11,-6 Z';
const LAYER_MID = 'M0,-5.5 L11,0 L0,5.5 L-11,0 Z';
const LAYER_LOW = 'M0,0.5 L11,6 L0,11.5 L-11,6 Z';
const DROP_BODY = 'M0,-12 C4,-6 8.5,-1.2 8.5,3.6 A8.5,8.5 0 0 1 -8.5,3.6 C-8.5,-1.2 -4,-6 0,-12 Z';
const DROP_CURLS = 'M-3.4,-0.4 C-5.4,2.6 -5,6.2 -2.4,8.2 M3.4,-0.4 C5.4,2.6 5,6.2 2.4,8.2';
const MOUNTAIN_RIDGE = 'M-12,8 L-6.8,-2 L-4.6,0.6 L-1,-9 L2.6,-1.2 L5,-4 L12,8';
const MOUNTAIN_FACETS = 'M-1,-9 L1,0 L-3,8 H-7 L-4.6,0.6 Z M5,-4 L6,2 L3.4,8 H0.4 L2.6,-1.2 Z';
const BOLT = 'M1,-12 H6.5 L2.5,-3 H8 L-5,12 L-1.5,1.5 H-7 Z';
const STAR_POINTS = 'M0,-12.5 L1.7,-1.7 L12,0 L1.7,1.7 L0,12.5 L-1.7,1.7 L-12,0 L-1.7,-1.7 Z';
const STAR_RING = 'M6.6,0 A6.6,6.6 0 1 1 -6.6,0 A6.6,6.6 0 1 1 6.6,0';
const STAR_RAYS = 'M-8.8,-8.8 L-6,-6 M8.8,-8.8 L6,-6 M8.8,8.8 L6,6 M-8.8,8.8 L-6,6';
const MANA_SMALL = 'M-6.4,-6.4 L0,-2 L6.4,-6.4 L2,0 L6.4,6.4 L0,2 L-6.4,6.4 L-2,0 Z';
const MANA_GEM = 'M0,-3.2 L3.2,0 L0,3.2 L-3.2,0 Z';

// The sprig: each leaf runs from its base on the stem to its tip, `w` wide.
const SPRIG_STEM = 'M-2.4,11.5 C-4,6 0,0 3.6,-3.6';
const SPRIG_LEAVES: [number, number, number, number, number][] = [
  [3.4, -3.4, 8.6, -11.6, 5.4],
  [0.4, -0.8, -3.2, -9.6, 4.8],
  [1.4, 2.2, 10.8, -0.8, 4.8],
  [-1.6, 3.6, -10.8, -2.6, 5.4],
  [-3, 8, -10.6, 10.6, 3.6],
  [-2.6, 7, 4.8, 7.6, 3.2],
];
const n1 = (v: number) => Number(v.toFixed(1));
const leafBlade = ([bx, by, tx, ty, w]: number[]) => {
  const len = Math.hypot(tx - bx, ty - by);
  const nx = (-(ty - by) / len) * w;
  const ny = ((tx - bx) / len) * w;
  const mx = (bx + tx) / 2;
  const my = (by + ty) / 2;
  return `M${bx},${by} Q${n1(mx + nx)},${n1(my + ny)} ${tx},${ty} Q${n1(mx - nx)},${n1(my - ny)} ${bx},${by} Z`;
};
const leafRib = ([bx, by, tx, ty]: number[]) =>
  `M${bx},${by} L${n1(bx + (tx - bx) * 0.7)},${n1(by + (ty - by) * 0.7)}`;
const SPRIG_BLADES = SPRIG_LEAVES.map(leafBlade).join(' ');
const SPRIG_RIBS = SPRIG_LEAVES.map(leafRib).join(' ');

export const ICON_PATHS: Record<string, string> = {
  fire: `${FIRE_BODY} ${FIRE_CURL}`,
  wind: WIND_LINES,
  layers: 'M0,-10 L10,-5.5 L0,-1 L-10,-5.5 Z M-10,-0.5 L0,4 L10,-0.5 M-10,4.5 L0,9 L10,4.5',
  drop: `${DROP_BODY} ${DROP_CURLS}`,
  mountain: MOUNTAIN_RIDGE,
  leaf: `${SPRIG_STEM} ${SPRIG_BLADES}`,
  bolt: BOLT,
  star: `${STAR_POINTS} ${STAR_RAYS} ${STAR_RING}`,
  mana: `${STAR_POINTS} ${MANA_SMALL}`,
  target:
    'M8,0 A8,8 0 1 1 -8,0 A8,8 0 1 1 8,0 M3,0 A3,3 0 1 1 -3,0 A3,3 0 1 1 3,0 M0,-11.5 V-6 M0,6 V11.5 M-11.5,0 H-6 M6,0 H11.5',
  shield: 'M0,-10.5 L8.5,-7 V0 C8.5,5.5 4.5,9 0,11 C-4.5,9 -8.5,5.5 -8.5,0 V-7 Z',
  moon: 'M4,-9 A9.5,9.5 0 1 0 9,4 A7.5,7.5 0 0 1 4,-9 Z',
  book:
    'M0,-7 C-3,-9 -7,-9 -10.5,-8 V8 C-7,7 -3,7 0,9 C3,7 7,7 10.5,8 V-8 C7,-9 3,-9 0,-7 Z M0,-7 V9',
  pencil: 'M-9,9 L-8,4 L5,-9 L9,-5 L-4,8 Z M3,-7 L7,-3',
  close: 'M-8,-8 L8,8 M8,-8 L-8,8',
  check: 'M-7,0.5 L-2,6 L8,-6',
  clock: 'M9.5,0 A9.5,9.5 0 1 1 -9.5,0 A9.5,9.5 0 1 1 9.5,0 M0,-5.5 V0 L4,2.5',
  bug:
    'M5,1 A5,6 0 1 1 -5,1 A5,6 0 1 1 5,1 M-3,-6 L-5,-10 M3,-6 L5,-10 M-5,-1 H-10 M5,-1 H10 M-5,4 L-9,7 M5,4 L9,7 M0,-5 V7',
  replay: 'M-8,-2 A8.5,8.5 0 1 1 -6,6.5 M-8.5,-9 V-2 H-1.5',
  snow:
    'M0,-11 V11 M-9.5,-5.5 L9.5,5.5 M-9.5,5.5 L9.5,-5.5 M-3,-9 L0,-6.5 L3,-9 M-3,9 L0,6.5 L3,9',
};

// A tone of a "#rrggbb" color: `light` mixes toward white (above 0) or black (below 0),
// `hue` turns it by that many degrees, `sat` scales its saturation. Any other color
// string comes back unchanged.
export function shade(color: string, light: number, hue = 0, sat = 1): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const v = parseInt(m[1], 16);
  let [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => c / 255);
  if (hue !== 0) {
    // Rotation about the grey axis; greys stay grey.
    const a = (hue * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a) / Math.sqrt(3);
    const k = (1 - c) / 3;
    [r, g, b] = [
      r * (c + k) + g * (k - s) + b * (k + s),
      r * (k + s) + g * (c + k) + b * (k - s),
      r * (k - s) + g * (k + s) + b * (c + k),
    ];
  }
  if (sat !== 1) {
    const grey = 0.3 * r + 0.59 * g + 0.11 * b;
    [r, g, b] = [r, g, b].map((c) => grey + (c - grey) * sat);
  }
  const target = light > 0 ? 1 : 0;
  const t = Math.abs(light);
  const hex = [r, g, b]
    .map((c) => Math.round(Math.min(1, Math.max(0, c + (target - c) * t)) * 255).toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}

type Tone = [light: number, hue?: number, sat?: number];
interface Layer {
  d: string;
  fill?: Tone;
  stroke?: Tone;
  weight?: number; // multiple of the icon's stroke width
}

const PALE: Tone = [0.45];
const RICH: Record<string, Layer[]> = {
  fire: [
    { d: FIRE_BODY, fill: [-0.28, -16, 1.7], stroke: [0, 20, 1.6] },
    { d: `${FIRE_CURL} ${FIRE_TONGUES}`, stroke: [0.05, 26, 1.6], weight: 0.8 },
  ],
  wind: [{ d: WIND_LINES, stroke: [0], weight: 1.2 }],
  layers: [
    { d: LAYER_LOW, fill: [-0.5, 0, 1.5], stroke: PALE, weight: 0.85 },
    { d: LAYER_MID, fill: [-0.5, 0, 1.5], stroke: PALE, weight: 0.85 },
    { d: LAYER_TOP, fill: [-0.42, 0, 1.5], stroke: PALE, weight: 0.85 },
    { d: 'M0,-6.1 V-5.9', stroke: PALE, weight: 0.6 },
  ],
  drop: [
    { d: DROP_BODY, fill: [-0.3, 12, 1.6], stroke: [0.7] },
    { d: DROP_CURLS, stroke: [0.7], weight: 0.7 },
  ],
  mountain: [
    { d: `${MOUNTAIN_RIDGE} Z`, fill: [-0.36, -4, 1.5] },
    { d: MOUNTAIN_FACETS, fill: [-0.5, -4, 1.5] },
    { d: MOUNTAIN_RIDGE, stroke: [0.35, 6, 1.6], weight: 1.1 },
  ],
  leaf: [
    { d: SPRIG_STEM, stroke: [0.3, -8, 1.3] },
    { d: SPRIG_BLADES, fill: [0.3, -8, 1.3] },
    { d: SPRIG_RIBS, stroke: [-0.15], weight: 0.35 },
  ],
  bolt: [{ d: BOLT, fill: [-0.5, -4, 1.2], stroke: [0.12, 6, 1.3], weight: 0.9 }],
  star: [
    { d: STAR_RING, fill: [-0.42, 0, 1.6], stroke: [0.8] },
    { d: STAR_RAYS, stroke: [0.75], weight: 0.7 },
    { d: STAR_POINTS, fill: [0.9] },
  ],
  mana: [
    { d: MANA_SMALL, fill: [0.6] },
    { d: STAR_POINTS, fill: [0.8] },
    { d: MANA_GEM, fill: [-0.3, 0, 1.5] },
  ],
};

export interface IconOpts {
  stroke?: number;
  fill?: string;
  glow?: boolean;
  opacity?: number;
}

// Draws the named icon centered at (cx, cy), `size` pixels across. Passing `fill`
// draws the flat single-path form instead of the layered one.
export function icon(name: string, cx: number, cy: number, size: number, color: string, o: IconOpts = {}): string {
  const d = ICON_PATHS[name];
  if (!d) throw new Error(`unknown icon ${name}`);
  const k = size / 24;
  const sw = (o.stroke ?? STROKE.medium * 0.8) / k;
  const layers = o.fill === undefined ? RICH[name] : undefined;
  const attrs =
    `transform="translate(${cx} ${cy}) scale(${k})" stroke-linecap="round" stroke-linejoin="round"` +
    (o.glow ? ' filter="url(#glow)"' : '') +
    (o.opacity !== undefined ? ` opacity="${o.opacity}"` : '');
  if (!layers) {
    return `<path d="${d}" ${attrs} fill="${o.fill ?? 'none'}" stroke="${color}" stroke-width="${sw.toFixed(2)}"/>`;
  }
  const tone = (t: Tone | undefined) => (t ? shade(color, t[0], t[1] ?? 0, t[2] ?? 1) : 'none');
  return (
    `<g ${attrs}>` +
    layers
      .map((l) =>
        `<path d="${l.d}" fill="${tone(l.fill)}" stroke="${tone(l.stroke)}" stroke-width="${(sw * (l.weight ?? 1)).toFixed(2)}"/>`)
      .join('') +
    '</g>'
  );
}
