// Flat-shape drawing helpers shared by the scene select cards and the four forces sheet.
// All of it is drawing only: floating point is fine here.
import { rng } from '@runewright/render';

export type Pt = [number, number];

const n = (v: number) => +v.toFixed(1);

// A smooth path through the points (Catmull-Rom turned into cubic curves).
export function curve(pts: Pt[], closed = false): string {
  const len = pts.length;
  const p = (i: number) => (closed ? pts[(i + len) % len] : pts[Math.max(0, Math.min(len - 1, i))]);
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  const last = closed ? len : len - 1;
  for (let i = 0; i < last; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d +=
      ` C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)}` +
      ` ${n(c[0] - (e[0] - b[0]) / 6)},${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`;
  }
  return closed ? `${d} Z` : d;
}

// A filled smooth closed shape.
export function blob(pts: Pt[], fill: string, attrs = ''): string {
  return `<path d="${curve(pts, true)}" fill="${fill}" ${attrs}/>`;
}

// A filled straight-edged shape.
export function poly(pts: Pt[], fill: string, attrs = ''): string {
  return `<polygon points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${fill}" ${attrs}/>`;
}

// Land with a smooth top edge, filled straight down to bottomY.
export function land(top: Pt[], bottomY: number, fill: string, attrs = ''): string {
  const first = top[0];
  const end = top[top.length - 1];
  return `<path d="${curve(top)} L${n(end[0])},${bottomY} L${n(first[0])},${bottomY} Z" fill="${fill}" ${attrs}/>`;
}

// A smooth stroked line.
export function line(pts: Pt[], color: string, width: number, attrs = ''): string {
  return `<path d="${curve(pts)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${attrs}/>`;
}

// A tapering band along a centre line: each point is [x, y, halfWidth].
export function ribbon(pts: Array<[number, number, number]>, fill: string, attrs = ''): string {
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach(([x, y, w], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const k = Math.hypot(dx, dy) || 1;
    left.push([x - (dy / k) * w, y + (dx / k) * w]);
    right.push([x + (dy / k) * w, y - (dx / k) * w]);
  });
  return blob([...left, ...right.reverse()], fill, attrs);
}

// A tiered pine with its base at (x, y).
export function pineTree(x: number, y: number, h: number, fill: string, shade?: string): string {
  const tiers = 4;
  let d = '';
  let s = '';
  for (let i = 0; i < tiers; i++) {
    const top = y - h + i * h * 0.2;
    const bottom = y - h * 0.66 + i * h * 0.195;
    const half = h * (0.12 + i * 0.064);
    d += `M${n(x)},${n(top)} L${n(x + half)},${n(bottom)} Q${n(x)},${n(bottom - h * 0.07)} ${n(x - half)},${n(bottom)} Z `;
    s += `M${n(x)},${n(top)} L${n(x + half)},${n(bottom)} Q${n(x + half * 0.5)},${n(bottom - h * 0.05)} ${n(x + half * 0.15)},${n(bottom - h * 0.04)} Z `;
  }
  return (
    `<rect x="${n(x - h * 0.025)}" y="${n(y - h * 0.1)}" width="${n(h * 0.05)}" height="${n(h * 0.1)}" fill="#4a3328"/>` +
    `<path d="${d}" fill="${fill}"/>` +
    (shade ? `<path d="${s}" fill="${shade}"/>` : '')
  );
}

// Pines listed as [x, baseY, height].
export function pineRow(trees: Array<[number, number, number]>, fill: string, shade?: string): string {
  return trees.map(([x, y, h]) => pineTree(x, y, h, fill, shade)).join('');
}

// A birch trunk from its base (x0, y0) up to (x1, y1), w wide at the base.
export function birchTrunk(x0: number, y0: number, x1: number, y1: number, w: number): string {
  const top = w * 0.55;
  let ticks = '';
  const count = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 2.2)));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.6) / (count + 0.4);
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    const side = i % 2 ? 1 : -1;
    ticks += `<path d="M${n(cx + side * w * 0.5)},${n(cy)} q${n(-side * w * 0.35)},${n(-w * 0.2)} ${n(-side * w * 0.7)},${n(w * 0.05)}" fill="none" stroke="#5a4038" stroke-width="${n(w * 0.2)}" stroke-linecap="round"/>`;
  }
  return (
    poly([[x0 - w / 2, y0], [x1 - top / 2, y1], [x1 + top / 2, y1], [x0 + w / 2, y0]], '#fbf1dc') +
    poly([[x0 + w * 0.12, y0], [x1 + top * 0.12, y1], [x1 + top / 2, y1], [x0 + w / 2, y0]], '#ecc9b4') +
    ticks
  );
}

// A leafy mass: flat circles scattered inside an ellipse, darker ones first.
export function leafMass(cx: number, cy: number, rx: number, ry: number, seed: number, colors: string[] = ['#e39a1c', '#fbc02a', '#fdd648']): string {
  const r = rng(seed);
  let s = '';
  const per = Math.max(5, Math.round((rx + ry) / 9));
  colors.forEach((color, layer) => {
    for (let i = 0; i < per; i++) {
      const a = r() * Math.PI * 2;
      const k = Math.sqrt(r()) * (1 - layer * 0.18);
      const size = (0.2 + r() * 0.16) * Math.min(rx, ry) * (1.5 - layer * 0.25);
      s += `<circle cx="${n(cx + Math.cos(a) * rx * k)}" cy="${n(cy + Math.sin(a) * ry * k - layer * ry * 0.1)}" r="${n(size)}" fill="${color}"/>`;
    }
  });
  return s;
}

// The ruined arches on the horizon. (x, y) is the bottom-left; 128 by 60 at s = 1.
export function ruin(x: number, y: number, s: number, color: string): string {
  return (
    `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" fill-rule="evenodd" fill="${color}" d="` +
    'M30,0 V-50 L40,-55 L50,-51 L60,-58 L80,-56 L92,-52 V0 Z ' +
    'M38,0 V-30 A9,11 0 0 1 56,-30 V0 Z M64,0 V-30 A9,11 0 0 1 82,-30 V0 Z ' +
    'M8,0 V-32 L14,-37 L19,-30 V0 Z M21,0 V-22 h7 V0 Z ' +
    'M98,0 V-20 L104,-25 L117,-22 V0 H113 V-11 A4,5 0 0 0 104,-11 V0 Z M121,0 V-10 h7 V0 Z"/>'
  );
}

// A faceted boulder: (x, y) is the bottom-left corner.
export function boulder(x: number, y: number, w: number, h: number, top = '#c8907a', side = '#775f66', dark = '#5c4f5a'): string {
  return (
    poly([[x, y], [x + w * 0.06, y - h * 0.62], [x + w * 0.3, y - h], [x + w * 0.72, y - h * 0.92], [x + w * 0.94, y - h * 0.45], [x + w, y]], side) +
    poly([[x + w * 0.06, y - h * 0.62], [x + w * 0.3, y - h], [x + w * 0.72, y - h * 0.92], [x + w * 0.56, y - h * 0.6]], top) +
    poly([[x + w * 0.56, y - h * 0.6], [x + w * 0.72, y - h * 0.92], [x + w * 0.94, y - h * 0.45], [x + w, y], [x + w * 0.5, y]], dark)
  );
}

export function daisy(x: number, y: number, r: number, petal = '#fff6dc'): string {
  let s = `<path d="M${n(x)},${n(y)} v${n(r * 2.6)}" stroke="#6f8a2e" stroke-width="${n(r * 0.28)}"/>`;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    s += `<circle cx="${n(x + Math.cos(a) * r * 0.62)}" cy="${n(y + Math.sin(a) * r * 0.62)}" r="${n(r * 0.48)}" fill="${petal}"/>`;
  }
  return `${s}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.36)}" fill="#f5a623"/>`;
}

// A lupine spike with its foot at (x, y).
export function lupine(x: number, y: number, h: number, color = '#b77be0', light = '#d9a6f4'): string {
  let s = `<path d="M${n(x)},${n(y)} V${n(y - h * 0.5)}" stroke="#5f8a2e" stroke-width="${n(h * 0.05)}"/>`;
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const cy = y - h * (0.4 + (i * 0.6) / rows);
    const half = h * 0.13 * (1 - i / (rows + 1.5));
    s +=
      `<circle cx="${n(x - half)}" cy="${n(cy)}" r="${n(half * 0.95)}" fill="${color}"/>` +
      `<circle cx="${n(x + half)}" cy="${n(cy - h * 0.03)}" r="${n(half * 0.95)}" fill="${i % 2 ? color : light}"/>`;
  }
  return s + `<circle cx="${n(x)}" cy="${n(y - h)}" r="${n(h * 0.04)}" fill="${light}"/>`;
}

// A flat-bottomed cloud centred on (cx, cy).
export function cloudBank(cx: number, cy: number, w: number, color: string, opacity = 1): string {
  const h = w * 0.16;
  return (
    `<path d="M${n(cx - w / 2)},${n(cy)} q${n(w * 0.06)},${n(-h * 0.5)} ${n(w * 0.2)},${n(-h * 0.45)} ` +
    `q${n(w * 0.08)},${n(-h * 0.9)} ${n(w * 0.26)},${n(-h * 0.5)} q${n(w * 0.14)},${n(-h * 0.5)} ${n(w * 0.24)},${n(h * 0.35)} ` +
    `q${n(w * 0.2)},${n(h * 0.05)} ${n(w * 0.3)},${n(h * 0.6)} Z" fill="${color}" opacity="${opacity}"/>`
  );
}

// The low sun with a soft halo and two thin cloud bars across it.
export function lowSun(cx: number, cy: number, r: number, bar = '#fbc56a'): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${n(r * 1.7)}" fill="#ffd86a" opacity="0.22"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fef4a6"/>` +
    `<rect x="${n(cx - r * 1.2)}" y="${n(cy + r * 0.3)}" width="${n(r * 2.3)}" height="${n(r * 0.14)}" rx="${n(r * 0.07)}" fill="${bar}"/>` +
    `<rect x="${n(cx - r * 0.7)}" y="${n(cy + r * 0.62)}" width="${n(r * 1.7)}" height="${n(r * 0.1)}" rx="${n(r * 0.05)}" fill="${bar}"/>`
  );
}

// A vertical gradient rectangle; the id must be unique in the app.
export function gradientRect(id: string, x: number, y: number, w: number, h: number, stops: string[]): string {
  const s = stops.map((c, i) => `<stop offset="${n(i / (stops.length - 1))}" stop-color="${c}"/>`).join('');
  return (
    `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${s}</linearGradient></defs>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`
  );
}

// A running deer silhouette facing right, centred on its body; about 150 wide at s = 1.
export function runningDeer(x: number, y: number, s: number, color: string, antlers: boolean): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">` +
    '<path stroke="none" d="M-45,-8 C-30,-22 10,-22 30,-16 L48,-40 L60,-46 L72,-36 L58,-30 L46,-6 C40,6 10,10 -30,6 C-42,4 -48,0 -45,-8 Z"/>' +
    '<path fill="none" stroke-width="6" d="M36,0 L60,12 L74,8 M28,4 L42,24 L54,28 M-36,2 L-62,20 L-76,16 M-30,4 L-46,26 L-60,36 M-46,-8 l-9,-7"/>' +
    (antlers ? '<path fill="none" stroke-width="3" d="M56,-44 C50,-58 42,-60 38,-72 M51,-55 L60,-68 M45,-62 L36,-58 M61,-44 C65,-56 75,-58 77,-70 M67,-55 L61,-66 M72,-60 L80,-58"/>' : '') +
    '</g>'
  );
}
