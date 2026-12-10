// Scene pieces shared by the six spell panels. All coordinates are panel-local "design pixels"
// (the design image's own resolution); six-spells.ts scales each scene onto the stage.
import { PALETTE, UI, rng } from '@runewright/render';

export const GRASS = { dark: '#4f5f27', mid: '#737a29', light: '#98942a', pale: '#b0a232' } as const;
export const STONE = { top: '#c4917c', face: '#a8787c', shade: '#7d5f7c', dark: '#655070' } as const;
export const WATER = { deep: '#2a9fb2', mid: '#45c2cf', light: '#9fe8ea' } as const;

export function poly(points: string, fill: string, opacity = 1): string {
  return `<polygon points="${points}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}

export function shape(d: string, fill: string, opacity = 1): string {
  return `<path d="${d}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}

export function line(d: string, stroke: string, width: number, extra = ''): string {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}

// A soft-edged grass patch: an ellipse of a lighter or darker green.
export function patch(cx: number, cy: number, rx: number, ry: number, fill: string, tilt = 0): string {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${tilt} ${cx} ${cy})"/>`;
}

// A grass-topped rock ledge. (x, y) is the top-left of the grass top, which is w by h;
// the cut face hangs `drop` below its front edge and tapers out at both ends.
export function cliff(x: number, y: number, w: number, h: number, drop: number, top: string = GRASS.light): string {
  const a = [x, y + h * 0.45];
  const b = [x + w * 0.24, y + h * 0.92];
  const c = [x + w * 0.68, y + h];
  const e = [x + w, y + h * 0.5];
  const bd = [b[0] + w * 0.02, b[1] + drop * 0.85];
  const cd = [c[0] + w * 0.04, c[1] + drop];
  return (
    poly(`${a} ${b} ${bd} ${x + w * 0.06},${a[1] + drop * 0.5}`, STONE.top) +
    poly(`${b} ${c} ${cd} ${bd}`, STONE.face) +
    poly(`${c} ${e} ${e[0] - w * 0.04},${e[1] + drop * 0.55} ${cd}`, STONE.shade) +
    poly(`${b[0]},${b[1] + drop * 0.5} ${c[0]},${c[1] + drop * 0.55} ${cd} ${bd}`, STONE.shade, 0.4) +
    poly(`${a} ${x + w * 0.2},${y + h * 0.08} ${x + w * 0.72},${y} ${e} ${c} ${b}`, top) +
    poly(`${x + w * 0.3},${y + h * 0.3} ${x + w * 0.7},${y + h * 0.2} ${x + w * 0.85},${y + h * 0.5} ${x + w * 0.45},${y + h * 0.7}`, GRASS.pale, 0.5)
  );
}

// A faceted boulder; (x, y) is its bottom-left corner.
export function boulder(x: number, y: number, w: number, h: number, snow = false): string {
  const top = snow ? '#eef2fa' : STONE.top;
  return (
    poly(`${x},${y - h * 0.15} ${x + w * 0.12},${y - h * 0.7} ${x + w * 0.4},${y - h} ${x + w * 0.8},${y - h * 0.9} ${x + w},${y - h * 0.3} ${x + w * 0.9},${y} ${x + w * 0.1},${y}`, STONE.shade) +
    poly(`${x + w * 0.12},${y - h * 0.7} ${x + w * 0.4},${y - h} ${x + w * 0.8},${y - h * 0.9} ${x + w * 0.62},${y - h * 0.52} ${x + w * 0.2},${y - h * 0.45}`, top) +
    poly(`${x + w * 0.62},${y - h * 0.52} ${x + w * 0.8},${y - h * 0.9} ${x + w},${y - h * 0.3} ${x + w * 0.9},${y} ${x + w * 0.55},${y}`, STONE.dark) +
    poly(`${x},${y - h * 0.15} ${x + w * 0.12},${y - h * 0.7} ${x + w * 0.2},${y - h * 0.45} ${x + w * 0.1},${y}`, STONE.face)
  );
}

export type TreeKind = 'green' | 'far' | 'burnt' | 'snowy' | 'dusk';

// A layered pine, base at (x, y). Burnt pines are dark silhouettes; snowy pines carry white caps.
export function tree(x: number, y: number, h: number, kind: TreeKind = 'green'): string {
  const body = kind === 'dusk' ? '#2b3a30' : kind === 'burnt' ? '#3d2529' : kind === 'far' ? '#35583a' : '#234a2c';
  const lit = kind === 'dusk' ? '#33463a' : kind === 'burnt' ? '#5a2f2c' : kind === 'far' ? '#47703c' : '#3a6a33';
  const half = h * 0.24;
  let s = `<rect x="${x - h * 0.03}" y="${y - h * 0.12}" width="${h * 0.06}" height="${h * 0.12}" fill="#4a3328"/>`;
  for (let i = 3; i >= 0; i--) {
    const t = i / 4;
    const top = y - h + t * h * 0.62;
    const bottom = top + h * 0.36;
    const w = half * (0.42 + t * 0.78);
    s +=
      poly(`${x},${top} ${x + w},${bottom} ${x + w * 0.35},${bottom - h * 0.04} ${x},${bottom} ${x - w * 0.4},${bottom - h * 0.04} ${x - w},${bottom}`, body) +
      poly(`${x},${top} ${x - w},${bottom} ${x - w * 0.4},${bottom - h * 0.04} ${x - w * 0.1},${bottom - h * 0.02}`, lit, 0.75);
    if (kind === 'snowy') {
      s += poly(`${x},${top} ${x + w * 0.8},${bottom - h * 0.05} ${x + w * 0.3},${bottom - h * 0.1} ${x},${bottom - h * 0.06} ${x - w * 0.5},${bottom - h * 0.11} ${x - w * 0.85},${bottom - h * 0.03}`, '#f2f5fb') +
        poly(`${x},${top} ${x + w * 0.8},${bottom - h * 0.05} ${x + w * 0.3},${bottom - h * 0.1} ${x + w * 0.1},${top + h * 0.12}`, '#c3c9ea', 0.8);
    }
  }
  return s;
}

export function trees(list: Array<[number, number, number]>, kind: TreeKind = 'green'): string {
  return [...list].sort((a, b) => a[1] - b[1]).map(([x, y, h]) => tree(x, y, h, kind)).join('');
}

// A lupine spike with its base at (x, y).
export function lupine(x: number, y: number, h: number, pink = false): string {
  let s = line(`M${x},${y} V${y - h}`, '#5f8030', 2.5);
  for (let k = 0; k < 6; k++) {
    const r = h * (0.13 - k * 0.014);
    s += `<circle cx="${x + (k % 2 ? r * 0.7 : -r * 0.7)}" cy="${y - h * (0.38 + k * 0.12)}" r="${r.toFixed(1)}" fill="${pink ? (k % 2 ? '#f0a6d8' : '#d884c4') : (k % 2 ? '#c79af2' : '#9b6fd4')}"/>`;
  }
  return s;
}

export function lupines(x: number, y: number, count: number, seed: number, gap = 22): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < count; i++) s += lupine(x + i * gap + (r() - 0.5) * 8, y + (r() - 0.5) * 14, 34 + r() * 26, r() > 0.75);
  return s;
}

export function daisy(x: number, y: number, r = 8, petal = '#fff8e6'): string {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    s += `<circle cx="${(x + Math.cos(a) * r * 0.7).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.7).toFixed(1)}" r="${(r * 0.52).toFixed(1)}" fill="${petal}"/>`;
  }
  return s + `<circle cx="${x}" cy="${y}" r="${(r * 0.4).toFixed(1)}" fill="${PALETTE.gold}"/>`;
}

// A stream drawn as stacked strokes along one path: deep teal, a lighter core, white ripples.
export function stream(d: string, width: number): string {
  return (
    line(d, WATER.deep, width) +
    line(d, WATER.mid, width * 0.62) +
    line(d, WATER.light, width * 0.2, `stroke-dasharray="${width * 0.9} ${width * 0.7}" opacity="0.9"`) +
    line(d, '#ffffff', Math.max(2, width * 0.07), `stroke-dasharray="${width * 0.5} ${width * 1.1}" stroke-dashoffset="${width * 0.6}" opacity="0.85" transform="translate(${width * 0.18} ${-width * 0.12})"`)
  );
}

// A solid arrowhead with its tip at (x, y), pointing along `deg`.
export function arrowHead(x: number, y: number, deg: number, size: number, fill: string): string {
  return `<path d="M0,0 L${-size},${-size * 0.55} L${-size * 0.7},0 L${-size},${size * 0.55} Z" fill="${fill}" transform="translate(${x} ${y}) rotate(${deg})"/>`;
}

// A glowing dashed spell path.
export function dashed(d: string, color: string = '#ffe9a8', width = 5): string {
  return (
    line(d, PALETTE.gold, width + 5, 'stroke-dasharray="22 12" opacity="0.55" filter="url(#glow)"') +
    line(d, color, width, 'stroke-dasharray="22 12"')
  );
}

// An outlined diamond marker.
export function gem(x: number, y: number, w: number, h: number, color: string, fill: string = color): string {
  return (
    `<path d="M${x},${y - h} L${x + w},${y} L${x},${y + h} L${x - w},${y} Z" fill="${fill}" fill-opacity="0.35" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M${x},${y - h * 0.4} L${x + w * 0.4},${y} L${x},${y + h * 0.4} L${x - w * 0.4},${y} Z" fill="#fffbe8"/>`
  );
}

// A four-point sparkle.
export function spark(x: number, y: number, u: number, color: string = UI.glowGold): string {
  return `<path d="M${x},${y - u} L${x + u * 0.22},${y - u * 0.22} L${x + u},${y} L${x + u * 0.22},${y + u * 0.22} L${x},${y + u} L${x - u * 0.22},${y + u * 0.22} L${x - u},${y} L${x - u * 0.22},${y - u * 0.22} Z" fill="${color}"/>`;
}

// The red-cloaked caster, feet at (x, y), about 135 tall at s = 1, staff raised to the right.
// Returns the markup; the staff crystal sits at (x + 62 s, y - 128 s).
export function mage(x: number, y: number, s = 1): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    '<ellipse cx="0" cy="2" rx="46" ry="9" fill="#2c3a1c" opacity="0.45"/>' +
    '<path d="M-10,-44 L-20,-4 L22,-4 L14,-48 Z" fill="#f3e3cf"/>' +
    '<path d="M4,-44 L8,-4 L22,-4 L14,-48 Z" fill="#d8c2b0"/>' +
    '<path d="M-22,-4 h16 M6,-4 h16" stroke="#33283d" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M-14,-108 C0,-124 24,-116 22,-94 C34,-78 32,-52 24,-34 L-44,-26 C-58,-32 -66,-44 -70,-58 C-46,-58 -26,-78 -14,-108 Z" fill="#c8322e"/>' +
    '<path d="M-70,-58 C-56,-50 -30,-44 -8,-52 L-12,-30 L-44,-26 C-58,-32 -66,-44 -70,-58 Z" fill="#8e1f2a"/>' +
    '<path d="M-14,-108 C0,-124 24,-116 22,-94 L6,-84 C-2,-90 -10,-98 -14,-108 Z" fill="#9c2230"/>' +
    '<path d="M4,-98 C12,-100 18,-96 18,-88 L8,-86 Z" fill="#3a2430"/>' +
    '<path d="M-26,-62 l9,-12 l9,12 l-9,12 Z M-26,-62 h18 M-17,-74 v24" fill="none" stroke="#f8bf2c" stroke-width="2.2"/>' +
    '<path d="M18,-78 L44,-90" stroke="#f3e3cf" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M28,-10 L60,-118" stroke="#5a3d2a" stroke-width="5" stroke-linecap="round"/>' +
    '<g filter="url(#glow)"><path d="M62,-146 L74,-128 L62,-110 L50,-128 Z" fill="#f4fffb" stroke="#ffd75a" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M62,-152 v-10 M80,-128 h10 M46,-140 l-8,-6 M78,-142 l8,-6" stroke="#fff3c0" stroke-width="3" stroke-linecap="round"/></g>' +
    '</g>'
  );
}

// A ground spell circle: two dashed rings with tick glyphs and four diamond markers.
// `fade` lets the right-hand half die away gradually, as the Quench circle does.
export function castCircle(cx: number, cy: number, rx: number, ry: number, fade = false): string {
  const gold = UI.glowGold;
  const ring = (k: number, w: number, dash: string) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * k}" ry="${ry * k}" fill="none" stroke="${gold}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  let glyphs = '';
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const gx = cx + Math.cos(a) * rx * 0.62;
    const gy = cy + Math.sin(a) * ry * 0.62;
    glyphs += `<path d="M-7,0 H7 M${i % 2 ? -4 : 4},-5 V5" stroke="${gold}" stroke-width="3" stroke-linecap="round" transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})"/>`;
  }
  const body =
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.8}" ry="${ry * 0.8}" fill="${gold}" opacity="0.12"/>` +
    ring(1, 5, `${rx * 0.42} ${rx * 0.1}`) + ring(0.8, 3.5, '') + ring(0.44, 3, `${rx * 0.2} ${rx * 0.08}`) + glyphs +
    gem(cx - rx, cy, rx * 0.16, ry * 0.15, gold) + gem(cx + rx, cy, rx * 0.16, ry * 0.15, gold) +
    gem(cx, cy - ry, rx * 0.1, ry * 0.2, gold) + gem(cx, cy + ry, rx * 0.1, ry * 0.2, gold);
  if (!fade) return `<g filter="url(#glow)">${body}</g>`;
  const id = `six-spells-fade-${Math.round(cx)}-${Math.round(cy)}`;
  return (
    `<defs><linearGradient id="${id}-ramp" gradientUnits="userSpaceOnUse" x1="${cx - rx * 0.35}" y1="0" x2="${cx + rx * 0.9}" y2="0">` +
    '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#4a4a4a"/></linearGradient>' +
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="${cx - rx * 1.4}" y="${cy - ry * 1.5}" width="${rx * 2.8}" height="${ry * 3}">` +
    `<rect x="${cx - rx * 1.4}" y="${cy - ry * 1.5}" width="${rx * 2.8}" height="${ry * 3}" fill="url(#${id}-ramp)"/></mask></defs>` +
    `<g mask="url(#${id})"><g filter="url(#glow)">${body}</g></g>`
  );
}

// One curling flame tongue in a unit box: base centered on the origin, tip hooking over at (0, -1).
const FLAME = 'M-0.3,0 C-0.6,-0.24 -0.4,-0.5 -0.08,-0.62 C0.16,-0.72 0.2,-0.88 0.02,-1 C0.42,-0.94 0.56,-0.7 0.4,-0.5 C0.3,-0.36 0.54,-0.2 0.3,0 Z';
const FLAME_LAYERS: Array<[number, string]> = [[1, '#dc402d'], [0.8, '#f26a2c'], [0.6, '#fbb02c'], [0.36, '#ffe98a']];

// A flame tongue: base x, base y, width (negative mirrors the curl), length, and lean in degrees.
export type Tongue = [number, number, number, number, number];

// Tongues drawn as one mass: every red shell first, then orange, gold and the pale cores.
export function flames(list: Tongue[]): string {
  return FLAME_LAYERS.map(([k, color]) =>
    list.map(([x, y, w, h, deg]) =>
      `<path d="${FLAME}" fill="${color}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${(w * k).toFixed(1)} ${(h * k).toFixed(1)})"/>`).join('')).join('');
}

// A fire of curling tongues rising from a base centered at (x, y), w wide and up to h tall.
export function fire(x: number, y: number, w: number, h: number, seed: number): string {
  const r = rng(seed);
  const n = Math.max(3, Math.round(w / (h * 0.17)));
  const list: Tongue[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const th = h * (0.5 + r() * 0.5) * (1 - Math.abs(t - 0.5) * 0.7);
    const tw = th * (0.5 + r() * 0.25) * (r() > 0.5 ? 1 : -1);
    list.push([x - w / 2 + w * t, y, tw, th, (t - 0.5) * 30 + (r() - 0.5) * 24]);
  }
  return `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h * 0.1}" fill="${FLAME_LAYERS[0][1]}"/>` + flames(list);
}

// A tapering crescent from a to b: an outer cubic and an inner one pulled in by (ox, oy).
export function crescent(a: number[], c1: number[], c2: number[], b: number[], ox: number, oy: number, fill: string, opacity = 1): string {
  return shape(`M${a} C${c1} ${c2} ${b} C${c2[0] + ox},${c2[1] + oy} ${c1[0] + ox},${c1[1] + oy} ${a} Z`, fill, opacity);
}
