// Drawing pieces used only by The Busiest Scene: smooth paths, tapered brush strokes, cliffs,
// trees, flames, veils of mana, small spell circles, wards and creature silhouettes.
// Drawing only.
import { UI, rng } from '@runewright/render';

export type P = [number, number];

export const f = (n: number) => n.toFixed(1);

// A smooth curve through the points (Catmull-Rom turned into cubic segments).
export function smooth(pts: P[], closed = false): string {
  const n = pts.length;
  const p = (i: number): P => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    d +=
      ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)}` +
      ` ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}

export function blob(pts: P[], fill: string, attrs = ''): string {
  return `<path d="${smooth(pts, true)}" fill="${fill}" ${attrs}/>`;
}

export function poly(pts: P[], fill: string, attrs = ''): string {
  return `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${fill}" ${attrs}/>`;
}

export interface Sample { x: number; y: number; nx: number; ny: number; t: number }

// Points along the smooth curve through pts, each with its unit normal and its position t in 0..1.
export function trace(pts: P[], per = 8, closed = false): Sample[] {
  const n = pts.length;
  const p = (i: number): P => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const segs = closed ? n : n - 1;
  const out: Sample[] = [];
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const steps = !closed && i === segs - 1 ? per + 1 : per;
    for (let k = 0; k < steps; k++) {
      const u = k / per;
      const at = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
      const slope = (a: number, b: number, c: number, d: number) =>
        0.5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * u + 3 * (3 * b - a - 3 * c + d) * u * u);
      const dx = slope(p0[0], p1[0], p2[0], p3[0]);
      const dy = slope(p0[1], p1[1], p2[1], p3[1]);
      const len = Math.hypot(dx, dy) || 1;
      out.push({ x: at(p0[0], p1[0], p2[0], p3[0]), y: at(p0[1], p1[1], p2[1], p3[1]), nx: -dy / len, ny: dx / len, t: (i + u) / segs });
    }
  }
  return out;
}

export type Width = (t: number) => number;

// Width profiles for brush strokes: pointed at both ends, or fat at the start and pointed at the end.
export const lens = (w: number, power = 0.6): Width => (t) => w * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), power);
export const comet = (w: number, power = 0.8): Width => (t) => w * Math.pow(1 - t, power);

// The outline of a stroke along the curve whose full width at t is width(t); `shift` slides the
// whole stroke sideways along the normal, and from..to keeps only part of the curve.
export function brushPath(pts: P[], width: Width, shift = 0, from = 0, to = 1): string {
  const s = trace(pts).filter((q) => q.t >= from - 1e-6 && q.t <= to + 1e-6);
  if (s.length < 2) return '';
  const local = (q: Sample) => (to > from ? (q.t - from) / (to - from) : 0);
  const side = (sign: number) => s.map((q) => {
    const o = shift + (sign * width(local(q))) / 2;
    return `${f(q.x + q.nx * o)},${f(q.y + q.ny * o)}`;
  });
  return `M${side(1).join(' L')} L${side(-1).reverse().join(' L')} Z`;
}

export function brush(pts: P[], width: Width, fill: string, attrs = '', shift = 0, from = 0, to = 1): string {
  return `<path d="${brushPath(pts, width, shift, from, to)}" fill="${fill}" ${attrs}/>`;
}

// Points along an elliptical arc from angle a0 to a1 (degrees, 0 = right, 90 = down), the
// ellipse being turned by `rot` degrees about its center.
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, rot = 0, n = 7): P[] {
  const c = Math.cos((rot * Math.PI) / 180);
  const s = Math.sin((rot * Math.PI) / 180);
  return Array.from({ length: n }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * c - y * s, cy + x * s + y * c] as P;
  });
}

const CLIFF = '#7b5c88';
const CLIFF_DARK = '#5a4674';
const CLIFF_LIT = '#b98490';
const RIM = '#f2a66c';

export interface MesaOpts { top?: string; glow?: string; seed?: number; rim?: boolean }

// A terrace: a smooth flat top with a faceted purple-brown cliff dropping `depth` below its
// front edge. The cliff thins out toward the two ends of the edge.
export function mesa(pts: P[], depth: number, o: MesaOpts = {}): string {
  const loop = trace(pts, 6, true);
  let iL = 0;
  let iR = 0;
  loop.forEach((q, i) => {
    if (q.x < loop[iL].x) iL = i;
    if (q.x > loop[iR].x) iR = i;
  });
  const walk = (from: number, to: number) => {
    const chain: Sample[] = [];
    for (let i = from; ; i = (i + 1) % loop.length) {
      chain.push(loop[i]);
      if (i === to) break;
    }
    return chain;
  };
  const a = walk(iL, iR);
  const b = walk(iR, iL).reverse();
  const meanY = (c: Sample[]) => c.reduce((s, q) => s + q.y, 0) / c.length;
  const front = meanY(a) > meanY(b) ? a : b;
  const r = rng((o.seed ?? 1) + Math.round(pts[0][0] * 3 + pts[0][1]));
  const m = front.length;
  const drop = front.map((_, j) => depth * (0.25 + 0.75 * Math.pow(Math.sin((Math.PI * j) / (m - 1)), 0.45)) * (0.82 + r() * 0.3));
  const foot = (j: number): P => [front[j].x, front[j].y + drop[j]];
  const face = poly([...front.map((q) => [q.x, q.y - 2] as P), ...front.map((_, j) => foot(m - 1 - j))], CLIFF);
  let facets = '';
  for (let j = 0; j < m - 1;) {
    const span = 2 + Math.floor(r() * 3);
    const k = Math.min(m - 1, j + span);
    const pick = r();
    const color = pick < 0.34 ? CLIFF_LIT : pick < 0.72 ? CLIFF_DARK : null;
    if (color) {
      facets += poly([[front[j].x, front[j].y - 2], [front[k].x, front[k].y - 2], foot(k), [(front[j].x + front[k].x) / 2, (foot(j)[1] + foot(k)[1]) / 2 + 2], foot(j)], color, 'opacity="0.85"');
    }
    j = k;
  }
  const rim = o.rim === false ? '' :
    `<polyline points="${front.slice(1, m - 1).map((q) => `${f(q.x)},${f(q.y + 1.5)}`).join(' ')}" fill="none" stroke="${RIM}" stroke-width="3" stroke-linejoin="round" opacity="0.85"/>`;
  const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
  const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.66 - 4, cy + (y - cy) * 0.6 - 2] as P);
  return face + facets + blob(pts, o.top ?? '#959a38') + rim + blob(inner, o.glow ?? '#aaa83a', 'opacity="0.7"');
}

// A faceted boulder: its outline, its sunlit upper face and its shaded side.
export function boulder(outline: P[], topFace: P[], shade: P[], top = '#b88486'): string {
  return poly(outline, '#806680') + poly(shade, '#544666') + poly(topFace, top) +
    `<polyline points="${topFace.slice(0, Math.ceil(topFace.length / 2) + 1).map(([x, y]) => `${x},${y}`).join(' ')}" fill="none" stroke="${RIM}" stroke-width="5" stroke-linejoin="round"/>`;
}

export interface Tone { main: string; shade: string; trunk: string }

export const PINE_DARK: Tone = { main: '#27504a', shade: '#183a3c', trunk: '#3a2a30' };
export const PINE_FAR: Tone = { main: '#3d4a45', shade: '#2c3a3c', trunk: '#3a2a30' };
export const PINE_FROST: Tone = { main: '#b8e8f6', shade: '#6fbfe4', trunk: '#e4f6fc' };
export const PINE_BURNT: Tone = { main: '#7a2830', shade: '#5c2030', trunk: '#4a1a26' };
export const PINE_CHAR: Tone = { main: '#5c3030', shade: '#43262e', trunk: '#3a2028' };

// A fir with drooping, ragged tiers. Trunk base at (x, y), h tall.
export function fir(x: number, y: number, h: number, tone: Tone = PINE_DARK): string {
  const tiers = h < 34 ? 3 : h < 60 ? 4 : 5;
  let main = '';
  let shade = '';
  const body = h * 0.9;
  for (let i = 0; i < tiers; i++) {
    const top = y - h + (i * body * 0.72) / tiers;
    const bottom = y - h + ((i + 1.55) * body) / (tiers + 0.55);
    const half = h * (0.08 + (0.18 * (i + 1)) / tiers);
    const sag = (bottom - top) * 0.16;
    main +=
      `M${f(x)},${f(top)} L${f(x + half)},${f(bottom)} L${f(x + half * 0.58)},${f(bottom - sag)} L${f(x + half * 0.3)},${f(bottom + sag * 0.3)}` +
      ` L${f(x)},${f(bottom - sag)} L${f(x - half * 0.3)},${f(bottom + sag * 0.3)} L${f(x - half * 0.58)},${f(bottom - sag)} L${f(x - half)},${f(bottom)} Z `;
    shade += `M${f(x)},${f(top)} L${f(x + half)},${f(bottom)} L${f(x + half * 0.58)},${f(bottom - sag)} L${f(x + half * 0.3)},${f(bottom + sag * 0.3)} L${f(x + half * 0.08)},${f(bottom - sag)} Z `;
  }
  return (
    `<rect x="${f(x - h * 0.025)}" y="${f(y - h * 0.16)}" width="${f(h * 0.05)}" height="${f(h * 0.16)}" fill="${tone.trunk}"/>` +
    `<path d="${main}" fill="${tone.main}"/><path d="${shade}" fill="${tone.shade}"/>`
  );
}

export type Tree = [number, number, number, Tone?];

// Trees drawn far to near so nearer ones overlap.
export function trees(list: Tree[], tone: Tone = PINE_DARK): string {
  return [...list].sort((a, b) => a[1] - b[1]).map(([x, y, h, t]) => fir(x, y, h, t ?? tone)).join('');
}

// One flame: [base x, base y, width, height, lean of the tip to the right].
export type Flame = [number, number, number, number, number];

function tonguePath([x, y, w, h, lean]: Flame, k: number): string {
  const sway = w * 0.32 * (lean >= 0 ? 1 : -1);
  const spine: P[] = [
    [x, y], [x + lean * 0.12 - sway * 0.5, y - h * k * 0.3], [x + lean * 0.42 + sway * 0.4, y - h * k * 0.62],
    [x + lean * 0.74 + sway * 0.1, y - h * k * 0.86], [x + lean * k, y - h * k],
  ];
  return brushPath(spine, (t) => w * k * Math.pow(1 - t, 0.72) * (1 + 0.18 * Math.sin(t * 7)));
}

export const FIRE_LAYERS: Array<[number, string]> = [[1, '#d9382c'], [0.84, '#f2602a'], [0.66, '#f98d2a'], [0.48, '#fdb92e'], [0.3, '#ffe566']];

// Flames merged into one blaze: every flame is drawn once per color layer, each layer smaller.
export function blaze(flames: Flame[], layers: Array<[number, string]> = FIRE_LAYERS): string {
  return layers.map(([k, color]) => `<path d="${flames.map((fl) => tonguePath(fl, k)).join(' ')}" fill="${color}"/>`).join('');
}

export type Ring = [number, number, number];

// A translucent veil of mana: a wavy tapered band with a pale fold, a bright upper edge and
// ring motes drifting on it.
export function veil(pts: P[], width: number, rings: Ring[] = [], o: { opacity?: number; color?: string; start?: number; end?: number } = {}): string {
  const start = o.start ?? 0.3;
  const end = o.end ?? 0.3;
  const body: Width = (t) => width * (t < 0.5 ? start + (1 - start) * Math.sin(Math.PI * t) : end + (1 - end) * Math.sin(Math.PI * t)) * (1 + 0.14 * Math.sin(t * 11 + width));
  const edge = trace(pts).map((q) => `${f(q.x - (q.nx * body(q.t)) / 2)},${f(q.y - (q.ny * body(q.t)) / 2)}`).join(' L');
  const motes = rings.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#caa6f8" fill-opacity="0.25" stroke="#f4e8ff" stroke-width="${f(Math.max(1.6, r * 0.24))}"/>`).join('');
  const r = rng(Math.round(pts[0][0] + pts[0][1] * 7));
  let marks = '';
  trace(pts, 3).forEach((q, i) => {
    if (i % 2 === 0) return;
    const o2 = (r() - 0.5) * body(q.t) * 0.6;
    const x = q.x + q.nx * o2;
    const y = q.y + q.ny * o2;
    marks += `<path d="M${f(x - 4)},${f(y)} l4,-3 l4,3 M${f(x + 9)},${f(y - 5)} l2,4" fill="none" stroke="#f1e2ff" stroke-width="1.4" stroke-linecap="round" opacity="0.75"/>`;
  });
  return (
    `<g opacity="${o.opacity ?? 1}">` +
    brush(pts, body, o.color ?? '#a45ee8', 'opacity="0.5"') +
    brush(pts, (t) => body(t) * 0.42, '#d2aefc', 'opacity="0.42"', -width * 0.16) +
    brush(pts, (t) => body(t) * 0.26, '#7e55cf', 'opacity="0.35"', width * 0.24) +
    `<path d="M${edge}" fill="none" stroke="#ecd6ff" stroke-width="1.8" opacity="0.8"/>` +
    marks + motes +
    '</g>'
  );
}

const GOLD = UI.glowGold;

// A small spell circle lying on the ground with a pillar of light rising from it.
export function spellCircle(cx: number, cy: number, r: number, pillar: number, light = '#fff3a8'): string {
  const ry = r * 0.34;
  let ticks = '';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const x = cx + Math.cos(a) * r * 1.1;
    const y = cy + Math.sin(a) * ry * 1.1;
    const u = r * 0.13;
    ticks += `<path d="M${f(x)},${f(y - u * 0.8)} L${f(x + u)},${f(y)} L${f(x)},${f(y + u * 0.8)} L${f(x - u)},${f(y)} Z" fill="#fff1a0" stroke="${GOLD}" stroke-width="1"/>`;
  }
  const dash = Math.max(2, r * 0.09);
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 1.3)}" ry="${f(ry * 1.45)}" fill="#ffd94a" opacity="0.1"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${f(ry)}" fill="#f6c93a" fill-opacity="0.1" stroke="${GOLD}" stroke-width="${f(Math.max(2, r * 0.06))}"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.84)}" ry="${f(ry * 0.84)}" fill="none" stroke="#fff1a0" stroke-width="${f(Math.max(1.6, r * 0.07))}" stroke-dasharray="${f(dash)} ${f(dash * 0.8)}" opacity="0.7"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.66)}" ry="${f(ry * 0.66)}" fill="none" stroke="${GOLD}" stroke-width="1.6"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.36)}" ry="${f(ry * 0.36)}" fill="#5fe6dc" fill-opacity="0.3" stroke="#fff6c0" stroke-width="1.6"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.1)}" ry="${f(ry * 0.14)}" fill="#3a2a40"/>` +
    ticks +
    (pillar > 0 ? beam(cx, cy, pillar, Math.max(4, r * 0.12), light) : '')
  );
}

// A tall beam of light standing on (x, y).
export function beam(x: number, y: number, h: number, w: number, color: string): string {
  return (
    `<path d="M${f(x - w * 1.6)},${y} L${f(x - w * 0.6)},${f(y - h * 0.7)} L${x},${f(y - h)} L${f(x + w * 0.6)},${f(y - h * 0.7)} L${f(x + w * 1.6)},${y} Z" fill="${color}" opacity="0.38"/>` +
    `<path d="M${f(x - w * 0.5)},${y} L${x},${f(y - h)} L${f(x + w * 0.5)},${y} Z" fill="${color}" opacity="0.95"/>`
  );
}

// A gold geodesic ward: a faceted dome of struts and bright nodes over a ground ring.
export function ward(cx: number, cy: number, r: number): string {
  const n = 8;
  const top = cy - r * 1.25;
  const rim: P[] = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy - r * 0.42 + Math.sin(a) * r * 0.72] as P;
  });
  const hub: P = [cx, cy - r * 0.55];
  const crown: P = [cx, top];
  const outline = rim.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  const struts = rim.map(([x, y]) => `M${f(hub[0])},${f(hub[1])} L${f(x)},${f(y)}`).join(' ') + ` M${f(crown[0])},${f(crown[1])} L${f(rim[n - 1][0])},${f(rim[n - 1][1])} M${f(crown[0])},${f(crown[1])} L${f(rim[0][0])},${f(rim[0][1])} M${f(crown[0])},${f(crown[1])} L${f(hub[0])},${f(hub[1])}`;
  const nodes = [...rim, crown].map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(3, r * 0.05))}" fill="#fff6c0"/>`).join('');
  return (
    `<polygon points="${f(crown[0])},${f(crown[1])} ${outline}" fill="#ffe27a" fill-opacity="0.08" stroke="none"/>` +
    `<polygon points="${outline}" fill="none" stroke="${GOLD}" stroke-width="${f(Math.max(2.6, r * 0.045))}" stroke-linejoin="round"/>` +
    `<path d="${struts}" stroke="${GOLD}" stroke-width="1.6" opacity="0.75" fill="none"/>` +
    nodes
  );
}

// A pale shield dome: half an ellipse of glassy light.
export function dome(cx: number, cy: number, rx: number, ry: number): string {
  return (
    `<path d="M${cx - rx},${cy} A${rx},${ry} 0 0 1 ${cx + rx},${cy} Z" fill="#9fe8e4" opacity="0.2"/>` +
    `<path d="M${cx - rx},${cy} A${rx},${ry} 0 0 1 ${cx + rx},${cy}" fill="none" stroke="#dcfffb" stroke-width="3.4" opacity="0.95"/>` +
    `<path d="M${f(cx - rx * 0.86)},${f(cy - ry * 0.2)} A${f(rx * 0.9)},${f(ry * 0.88)} 0 0 1 ${f(cx + rx * 0.1)},${f(cy - ry * 0.86)}" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.8"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(ry * 0.14)}" fill="none" stroke="#9feef0" stroke-width="1.8" opacity="0.75"/>`
  );
}

// A six-armed snowflake mark.
export function snowflake(cx: number, cy: number, r: number, color = '#ffffff'): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const bx = cx + c * r * 0.6;
    const by = cy + s * r * 0.6;
    d += `M${cx},${cy} L${f(cx + c * r)},${f(cy + s * r)} `;
    d += `M${f(bx)},${f(by)} L${f(bx + Math.cos(a + 0.9) * r * 0.34)},${f(by + Math.sin(a + 0.9) * r * 0.34)} `;
    d += `M${f(bx)},${f(by)} L${f(bx + Math.cos(a - 0.9) * r * 0.34)},${f(by + Math.sin(a - 0.9) * r * 0.34)} `;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(Math.max(1.8, r * 0.16))}" stroke-linecap="round"/>`;
}

// A four-point star glint.
export function glint(x: number, y: number, r: number, color = '#ffe680'): string {
  const k = r * 0.2;
  return `<path d="M${x},${f(y - r)} L${f(x + k)},${f(y - k)} L${f(x + r)},${y} L${f(x + k)},${f(y + k)} L${x},${f(y + r)} L${f(x - k)},${f(y + k)} L${f(x - r)},${y} L${f(x - k)},${f(y - k)} Z" fill="${color}"/>`;
}

export type Beast = 'deer' | 'stag' | 'rabbit' | 'boar' | 'bear' | 'fox';

const BEAST_SHAPES: Record<Beast, (c: string) => string> = {
  deer: (c) =>
    `<path d="M-24,-30 C-14,-36 8,-36 18,-32 L26,-48 L34,-50 L38,-43 L31,-40 L26,-26 C22,-18 6,-17 -16,-18 C-24,-19 -27,-25 -24,-30 Z" fill="${c}"/>` +
    `<path d="M20,-22 L34,-9 L39,-1 M15,-20 L22,-7 L16,0 M-20,-21 L-32,-9 L-41,-3 M-15,-20 L-13,-7 L-21,0 M29,-49 L27,-57" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    '<path d="M-25,-29 l-5,4" stroke="#f6ead8" stroke-width="3" stroke-linecap="round"/>',
  stag: (c) =>
    BEAST_SHAPES.deer(c) +
    '<path d="M31,-50 C29,-58 24,-61 22,-68 M30,-57 L36,-65 M26,-62 L20,-58 M35,-50 C38,-58 44,-60 46,-68 M39,-58 L34,-66 M43,-62 L49,-60" fill="none" stroke="#f3dfa6" stroke-width="2.4" stroke-linecap="round"/>',
  rabbit: (c) =>
    `<ellipse cx="0" cy="-11" rx="15" ry="8" fill="${c}"/><circle cx="15" cy="-19" r="6" fill="${c}"/>` +
    `<path d="M13,-23 L8,-39 L17,-25 M17,-23 L17,-40 L21,-23 M-10,-7 L-24,-1 M9,-7 L20,0" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    '<circle cx="-15" cy="-13" r="3.4" fill="#f6ead8"/>',
  boar: (c) =>
    `<path d="M-34,-10 C-38,-30 -20,-41 0,-38 C14,-41 26,-35 32,-27 L45,-20 L43,-13 L30,-11 C26,-5 10,-5 -22,-5 Z" fill="${c}"/>` +
    `<path d="M-24,-8 L-27,0 M-12,-7 L-10,0 M14,-7 L12,0 M24,-9 L27,0 M-34,-24 L-41,-28 M18,-37 L21,-44" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` +
    '<path d="M38,-14 l3,-6" stroke="#f6ead8" stroke-width="2.4" stroke-linecap="round"/>',
  bear: (c) =>
    `<path d="M-42,-12 C-48,-40 -24,-52 0,-47 C16,-52 32,-46 38,-38 L52,-32 L54,-24 L42,-19 C38,-9 14,-8 -28,-8 Z" fill="${c}"/>` +
    `<path d="M-30,-12 L-34,0 M-16,-10 L-12,0 M18,-10 L14,0 M30,-14 L34,0" stroke="${c}" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="34" cy="-43" r="5" fill="${c}"/>`,
  fox: (c) =>
    `<path d="M-20,-18 C-10,-24 8,-24 16,-20 L24,-28 L27,-21 L33,-17 L24,-13 C18,-9 4,-9 -14,-10 Z" fill="${c}"/>` +
    `<path d="M16,-12 L28,-2 M10,-11 L12,0 M-14,-12 L-26,-4 M-10,-11 L-10,0" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="M-19,-16 C-30,-18 -36,-12 -42,-14" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
};

// A creature silhouette facing right with its feet at (x, y).
export function beast(kind: Beast, x: number, y: number, s: number, color: string, flip = false): string {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${(flip ? -s : s).toFixed(2)} ${s.toFixed(2)})">${BEAST_SHAPES[kind](color)}</g>`;
}

// A puff of dust or foam: a few overlapping pale circles.
export function puff(x: number, y: number, s: number, color = '#fff6e0'): string {
  return (
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(6 * s)}" fill="${color}"/>` +
    `<circle cx="${f(x + 8 * s)}" cy="${f(y + 2 * s)}" r="${f(5 * s)}" fill="${color}"/>` +
    `<circle cx="${f(x - 7 * s)}" cy="${f(y + 3 * s)}" r="${f(4 * s)}" fill="${color}"/>`
  );
}
