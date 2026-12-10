// Flat vector scene pieces: sky, land, trees, fire, wind, water, creatures, spell circles.
// Everything is a filled path or a stroke. Positions are in stage units.
import { PALETTE, UI } from './tokens';
import { rng } from './svg';

let uid = 0;
const id = (p: string) => `${p}-${++uid}`;

// A sunset sky from top color down to a pale horizon, filling (x, y, w, h).
export function sky(x: number, y: number, w: number, h: number, stops: string[] = ['#c9647f', '#ee7f6c', '#f9a65c', '#fdd070']): string {
  const gid = id('sky');
  const s = stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('');
  return (
    `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1">${s}</linearGradient></defs>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${gid})"/>`
  );
}

export function sun(cx: number, cy: number, r: number): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r * 1.9}" fill="#ffe27a" opacity="0.25"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 1.35}" fill="#ffe27a" opacity="0.35"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff0a0"/>`
  );
}

// A flat cloud band.
export function cloud(cx: number, cy: number, w: number, color = '#f6a07a', opacity = 0.7): string {
  const h = w * 0.12;
  return `<path d="M${cx - w / 2},${cy} q${w * 0.1},${-h} ${w * 0.25},${-h * 0.6} q${w * 0.1},${-h} ${w * 0.3},${-h * 0.3} q${w * 0.2},${-h * 0.4} ${w * 0.45},${h * 0.9} Z" fill="${color}" opacity="${opacity}"/>`;
}

// A jagged mountain ridge between x0 and x1 with its base at baseY.
export function ridge(x0: number, x1: number, baseY: number, height: number, color: string, seed = 1, peaks = 5): string {
  const r = rng(seed);
  const step = (x1 - x0) / (peaks * 2);
  let d = `M${x0},${baseY}`;
  for (let i = 0; i <= peaks * 2; i++) {
    const up = i % 2 === 1;
    d += ` L${(x0 + i * step).toFixed(1)},${(baseY - (up ? height * (0.55 + r() * 0.45) : height * r() * 0.3)).toFixed(1)}`;
  }
  return `<path d="${d} L${x1},${baseY} Z" fill="${color}"/>`;
}

// A rolling hill: a smooth hump from x0 to x1, filled down to bottomY.
export function hill(x0: number, x1: number, topY: number, bottomY: number, color: string, skew = 0.5): string {
  const w = x1 - x0;
  const px = x0 + w * skew;
  return `<path d="M${x0},${bottomY} L${x0},${topY + (bottomY - topY) * 0.45} C${x0 + w * 0.2},${topY} ${px - w * 0.1},${topY} ${px},${topY} C${px + w * 0.2},${topY} ${x1 - w * 0.15},${topY + (bottomY - topY) * 0.3} ${x1},${topY + (bottomY - topY) * 0.5} L${x1},${bottomY} Z" fill="${color}"/>`;
}

// A stacked contour terrace: a flat green top with an ochre and mauve cut face.
export function terrace(x: number, y: number, w: number, h: number, top: string = PALETTE.meadow, face = '#b98a5e', shade = '#8a6a78'): string {
  return (
    `<path d="M${x},${y + h * 0.35} L${x + w * 0.12},${y} L${x + w * 0.8},${y} L${x + w},${y + h * 0.4} L${x + w * 0.92},${y + h} L${x},${y + h} Z" fill="${face}"/>` +
    `<path d="M${x + w * 0.8},${y} L${x + w},${y + h * 0.4} L${x + w * 0.92},${y + h} L${x + w * 0.74},${y + h} Z" fill="${shade}"/>` +
    `<path d="M${x},${y + h * 0.35} L${x + w * 0.12},${y} L${x + w * 0.8},${y} L${x + w},${y + h * 0.4} C${x + w * 0.6},${y + h * 0.52} ${x + w * 0.3},${y + h * 0.5} ${x},${y + h * 0.35} Z" fill="${top}"/>`
  );
}

// A pine tree with its trunk base at (x, y), h tall.
export function pine(x: number, y: number, h: number, color: string = PALETTE.pine, shade = '#2f5a30'): string {
  const w = h * 0.42;
  let d = '';
  let s = '';
  for (let i = 0; i < 4; i++) {
    const top = y - h + i * h * 0.2;
    const bottom = y - h * 0.62 + i * h * 0.19;
    const half = w * (0.26 + i * 0.25) / 1.0;
    d += `M${x},${top} L${x + half},${bottom} L${x - half},${bottom} Z `;
    s += `M${x},${top} L${x + half},${bottom} L${x + half * 0.2},${bottom} Z `;
  }
  return (
    `<rect x="${x - h * 0.03}" y="${y - h * 0.1}" width="${h * 0.06}" height="${h * 0.1}" fill="#4a3328"/>` +
    `<path d="${d}" fill="${color}"/><path d="${s}" fill="${shade}" opacity="0.55"/>`
  );
}

// A row of pines along a baseline, deterministic for a seed.
export function pines(x0: number, x1: number, y: number, count: number, hMin: number, hMax: number, seed = 1, color: string = PALETTE.pine, shade?: string): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + r() * 0.8)) / count;
    s += pine(x, y + (r() - 0.5) * hMin * 0.3, hMin + r() * (hMax - hMin), color, shade);
  }
  return s;
}

// A birch: pale trunk with dark ticks and golden leaf clumps. Base at (x, y).
export function birch(x: number, y: number, h: number, lean = 0, leaf: string = PALETTE.gold): string {
  const w = h * 0.045;
  const topX = x + lean;
  const r = rng(Math.round(x * 7 + h));
  let ticks = '';
  for (let i = 0; i < 9; i++) {
    const t = 0.08 + i * 0.1;
    const tx = x + lean * t;
    const ty = y - h * t;
    ticks += `<path d="M${tx - w},${ty} l${w * (0.8 + r())},${-w * 0.4}" stroke="#4a3a40" stroke-width="${w * 0.45}" stroke-linecap="round"/>`;
  }
  let leaves = '';
  for (let i = 0; i < 9; i++) {
    const lx = topX + (r() - 0.5) * h * 0.55;
    const ly = y - h * (0.72 + r() * 0.34);
    const lr = h * (0.09 + r() * 0.07);
    leaves += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${(lr * 1.25).toFixed(1)}" ry="${lr.toFixed(1)}" fill="${i % 3 === 0 ? '#e9a21f' : leaf}"/>`;
  }
  return (
    `<path d="M${x - w},${y} L${topX - w * 0.5},${y - h} L${topX + w * 0.5},${y - h} L${x + w},${y} Z" fill="#f6ead8"/>` +
    `<path d="M${x + w * 0.2},${y} L${topX + w * 0.1},${y - h} L${topX + w * 0.5},${y - h} L${x + w},${y} Z" fill="#d9c3c0"/>` +
    ticks + leaves
  );
}

// A round broadleaf tree (the style guide's "tree"). Base at (x, y).
export function roundTree(x: number, y: number, h: number, leaf: string = PALETTE.gold, trunk = '#f6ead8'): string {
  const c = [[0, -0.72, 0.3], [-0.24, -0.6, 0.22], [0.24, -0.6, 0.22], [-0.12, -0.84, 0.2], [0.14, -0.86, 0.2]];
  return (
    `<path d="M${x - h * 0.035},${y} L${x - h * 0.02},${y - h * 0.6} L${x + h * 0.02},${y - h * 0.6} L${x + h * 0.035},${y} Z" fill="${trunk}"/>` +
    `<path d="M${x},${y - h * 0.4} L${x - h * 0.16},${y - h * 0.6} M${x},${y - h * 0.34} L${x + h * 0.16},${y - h * 0.56}" stroke="${trunk}" stroke-width="${h * 0.025}"/>` +
    c.map(([dx, dy, r]) => `<circle cx="${x + dx * h}" cy="${y + dy * h}" r="${r * h}" fill="${leaf}"/>`).join('')
  );
}

// Overlapping flat flame tongues: red, orange, gold, pale-yellow core. Base centered at (x, y).
export function flame(x: number, y: number, w: number, h: number, seed = 1): string {
  const r = rng(seed);
  const layer = (k: number, color: string) => {
    const lw = w * k;
    const lh = h * k;
    const tongues = Math.max(3, Math.round(w / 60));
    let d = `M${x - lw / 2},${y}`;
    for (let i = 0; i < tongues; i++) {
      const a = x - lw / 2 + (lw * i) / tongues;
      const b = x - lw / 2 + (lw * (i + 1)) / tongues;
      const peak = y - lh * (0.45 + r() * 0.55);
      const lean = (b - a) * (0.3 + r() * 0.9);
      d += ` C${a + (b - a) * 0.1},${y - lh * 0.4} ${a + lean * 0.6},${peak + lh * 0.2} ${a + lean},${peak} C${a + lean - (b - a) * 0.2},${peak + lh * 0.35} ${b - (b - a) * 0.1},${y - lh * 0.5} ${b},${y - lh * 0.12}`;
    }
    return `<path d="${d} L${x + lw / 2},${y} Z" fill="${color}"/>`;
  };
  return layer(1, '#e8473a') + layer(0.8, '#f9813a') + layer(0.58, PALETTE.gold) + layer(0.32, '#fff0b0');
}

// A dark smoke bank above a fire.
export function smoke(cx: number, cy: number, w: number, h: number, color = '#5a4654'): string {
  const r = rng(Math.round(cx + cy));
  let s = '';
  for (let i = 0; i < 9; i++) {
    s += `<ellipse cx="${(cx + (r() - 0.5) * w).toFixed(1)}" cy="${(cy + (r() - 0.5) * h * 0.6).toFixed(1)}" rx="${(w * (0.18 + r() * 0.16)).toFixed(1)}" ry="${(h * (0.25 + r() * 0.2)).toFixed(1)}" fill="${color}" opacity="0.85"/>`;
  }
  return s;
}

// A wind vortex: nested elliptical arcs in white, sky and lilac. Center (cx, cy).
export function vortex(cx: number, cy: number, r: number, tilt = -18): string {
  const rings: Array<[number, number, string, number, number]> = [
    [1.0, 0.62, '#ffffff', 5, 0.9], [0.86, 0.5, PALETTE.sky, 9, 0.85], [0.7, 0.42, PALETTE.lilac, 12, 0.7],
    [0.56, 0.32, '#ffffff', 4, 0.9], [0.42, 0.24, PALETTE.sky, 8, 0.8], [0.26, 0.15, PALETTE.lilac, 7, 0.75],
  ];
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="${r * 0.8}" ry="${r * 0.5}" fill="#cfeaf5" opacity="0.28" transform="rotate(${tilt} ${cx} ${cy})"/>`;
  rings.forEach(([kx, ky, color, sw, op], i) => {
    const rx = r * kx;
    const ry = r * ky;
    const oy = cy + i * r * 0.07;
    s += `<path d="M${cx - rx},${oy} A${rx},${ry} 0 1 1 ${cx + rx * 0.55},${oy + ry * 0.83}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}" transform="rotate(${tilt + i * 9} ${cx} ${cy})"/>`;
  });
  return `<g filter="url(#glow)">${s}</g>`;
}

// Curved wind or energy ribbons from (x0, y0) to (x1, y1).
export function ribbons(x0: number, y0: number, x1: number, y1: number, colors: string[] = ['#9ff2ea', '#ffd75a', '#ffffff', '#f9935b'], seed = 3, spread = 60): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < colors.length * 2; i++) {
    const o1 = (r() - 0.5) * spread * 2;
    const o2 = (r() - 0.5) * spread * 2;
    const mx = (x0 + x1) / 2;
    s += `<path d="M${x0},${y0} C${x0 + (mx - x0) * 0.6},${y0 - 80 + o1} ${mx},${(y0 + y1) / 2 + 90 + o2} ${x1 + (r() - 0.5) * spread},${y1 + (r() - 0.5) * spread}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="${(1.5 + r() * 4).toFixed(1)}" stroke-linecap="round" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`;
  }
  return `<g filter="url(#glow)">${s}</g>`;
}

// A river: a filled band following points [x, y, halfWidth], with white ripple strokes.
export function river(points: Array<[number, number, number]>, color = '#2fb0b8', light = '#7fdcd8'): string {
  const left = points.map(([x, y, w]) => `${x - w},${y}`);
  const right = points.map(([x, y, w]) => `${x + w},${y}`).reverse();
  const r = rng(points.length * 31 + Math.round(points[0][0]));
  let ripples = '';
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y, w] = points[i];
    const [nx, ny] = points[i + 1];
    for (let k = 0; k < 3; k++) {
      const t = r();
      const px = x + (nx - x) * t + (r() - 0.5) * w * 1.2;
      const py = y + (ny - y) * t;
      const len = w * (0.25 + r() * 0.4);
      ripples += `<path d="M${px.toFixed(1)},${py.toFixed(1)} q${(len / 2).toFixed(1)},${-6} ${len.toFixed(1)},0" fill="none" stroke="${k === 0 ? '#ffffff' : light}" stroke-width="${k === 0 ? 2.5 : 4}" stroke-linecap="round" opacity="0.75"/>`;
    }
  }
  return `<polygon points="${left.join(' ')} ${right.join(' ')}" fill="${color}"/>${ripples}`;
}

// A faceted boulder with a lit top and a mauve shadow side. (x, y) is its bottom-left.
export function rock(x: number, y: number, w: number, h: number, top = '#c98f7a', side = '#8f6f86', dark = '#6f5a78'): string {
  return (
    `<path d="M${x},${y} L${x + w * 0.1},${y - h * 0.7} L${x + w * 0.45},${y - h} L${x + w * 0.85},${y - h * 0.8} L${x + w},${y} Z" fill="${side}"/>` +
    `<path d="M${x + w * 0.1},${y - h * 0.7} L${x + w * 0.45},${y - h} L${x + w * 0.85},${y - h * 0.8} L${x + w * 0.55},${y - h * 0.55} Z" fill="${top}"/>` +
    `<path d="M${x + w * 0.55},${y - h * 0.55} L${x + w * 0.85},${y - h * 0.8} L${x + w},${y} L${x + w * 0.6},${y} Z" fill="${dark}"/>`
  );
}

export type Mood = 'thriving' | 'wilting' | 'burning' | 'frozen' | 'fleeing';

// A side-view deer, facing right, feet at (x, y). s scales it (1 is about 90 wide).
export function deer(x: number, y: number, s = 1, body = '#b8763a', antlers = true, flip = false): string {
  const inner =
    `<path d="M-30,-44 C-18,-52 12,-52 24,-46 L34,-70 L44,-72 L50,-62 L42,-58 L36,-36 C34,-26 20,-22 -20,-24 C-30,-26 -34,-36 -30,-44 Z" fill="${body}"/>` +
    `<path d="M-26,-28 L-28,0 M-16,-26 L-14,0 M18,-26 L16,0 M28,-30 L30,0" stroke="${body}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M-32,-42 l-6,6" stroke="#f6ead8" stroke-width="4" stroke-linecap="round"/>` +
    '<circle cx="-8" cy="-40" r="1.6" fill="#f6dfb0"/><circle cx="2" cy="-43" r="1.6" fill="#f6dfb0"/><circle cx="12" cy="-39" r="1.6" fill="#f6dfb0"/>' +
    (antlers ? '<path d="M40,-72 C38,-84 30,-88 26,-96 M38,-82 L46,-92 M34,-86 L28,-80 M44,-72 C48,-82 56,-86 58,-96 M48,-82 L42,-90 M52,-86 L60,-84" fill="none" stroke="#f0d8a8" stroke-width="2.4" stroke-linecap="round"/>' : '');
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
}

// A kingfisher perched at (x, y), about 60 tall at s = 1.
export function kingfisher(x: number, y: number, s = 1): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    '<path d="M-6,-52 C6,-60 18,-52 16,-40 C24,-24 18,-6 6,0 L-4,-2 C-14,-12 -16,-34 -6,-52 Z" fill="#2a7fd0"/>' +
    '<path d="M-4,-40 C2,-36 4,-18 0,-4 L-6,-4 C-12,-14 -12,-30 -4,-40 Z" fill="#f08a2c"/>' +
    '<path d="M-8,-50 L-34,-46 L-8,-42 Z" fill="#33283d"/>' +
    '<circle cx="2" cy="-48" r="2.4" fill="#fff"/>' +
    '<path d="M8,-4 L22,16 L4,2 Z" fill="#1f5fa8"/>' +
    '</g>'
  );
}

// A flat silhouette bird in flight.
export function flyingBird(x: number, y: number, s = 1, color = '#4a3340'): string {
  return `<path d="M${x - 16 * s},${y - 6 * s} Q${x - 6 * s},${y - 8 * s} ${x},${y} Q${x + 6 * s},${y - 10 * s} ${x + 18 * s},${y - 8 * s} Q${x + 8 * s},${y - 2 * s} ${x + 2 * s},${y + 6 * s} Z" fill="${color}"/>`;
}

// Lupine-like flower spikes and daisies scattered in a box.
export function flowers(x: number, y: number, w: number, h: number, count: number, seed = 5): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < count; i++) {
    const fx = x + r() * w;
    const fy = y + r() * h;
    if (i % 2) {
      const fh = 26 + r() * 26;
      s += `<path d="M${fx.toFixed(1)},${fy.toFixed(1)} v${-fh.toFixed(1)}" stroke="#6f8a2e" stroke-width="2"/>`;
      for (let k = 0; k < 5; k++) s += `<circle cx="${(fx + (k % 2 ? 3 : -3)).toFixed(1)}" cy="${(fy - fh * (0.4 + k * 0.14)).toFixed(1)}" r="${(4.5 - k * 0.6).toFixed(1)}" fill="${k % 2 ? '#c08df0' : '#9a6fd0'}"/>`;
    } else {
      s += `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="7" fill="#fff6dc"/><circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="2.6" fill="${PALETTE.gold}"/>`;
    }
  }
  return s;
}

// A glowing spell circle seen in perspective: gold rings, rune ticks, teal inner rings,
// four diamond markers. Center (cx, cy), radii (rx, ry).
export function runeCircle(cx: number, cy: number, rx: number, ry: number, o: { gold?: string; teal?: string; fill?: boolean } = {}): string {
  const gold = o.gold ?? UI.glowGold;
  const teal = o.teal ?? UI.glowTeal;
  const k = ry / rx;
  const r = rng(Math.round(cx * 3 + cy));
  let glyphs = '';
  const n = 28;
  for (let i = 0; i < n; i++) {
    if (i % 7 === 0) continue;
    const a = (i / n) * Math.PI * 2;
    const gx = cx + Math.cos(a) * rx * 0.9;
    const gy = cy + Math.sin(a) * ry * 0.9;
    const u = rx * 0.035;
    const kind = Math.floor(r() * 4);
    const shape = kind === 0 ? `M${-u},${-u} V${u} M${-u},0 H${u} V${u}` : kind === 1 ? `M${-u},${u} L0,${-u} L${u},${u}` : kind === 2 ? `M${-u},${-u} H${u} V${u} H${-u} Z` : `M0,${-u} V${u} M${-u},${-u * 0.3} L${u},${u * 0.3}`;
    glyphs += `<path d="${shape}" transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)}) scale(1 ${k.toFixed(2)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})" fill="none" stroke="${gold}" stroke-width="2"/>`;
  }
  let marks = '';
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
    const mx = cx + dx * rx * 1.02;
    const my = cy + dy * ry * 1.02;
    const u = rx * 0.07;
    marks += `<path d="M${mx},${my - u * 0.7} L${mx + u},${my} L${mx},${my + u * 0.7} L${mx - u},${my} Z" fill="${gold}" fill-opacity="0.35" stroke="${gold}" stroke-width="2.4"/>`;
  });
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `M${cx + Math.cos(a) * rx * 0.2},${cy + Math.sin(a) * ry * 0.2} L${cx + Math.cos(a) * rx * 0.55},${cy + Math.sin(a) * ry * 0.55}`;
  }).join(' ');
  return (
    '<g filter="url(#glow)">' +
    (o.fill === false ? '' : `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.56}" ry="${ry * 0.56}" fill="${teal}" opacity="0.28"/>`) +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${gold}" stroke-width="4"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.8}" ry="${ry * 0.8}" fill="none" stroke="${gold}" stroke-width="2.4"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.08}" ry="${ry * 1.08}" fill="none" stroke="${gold}" stroke-width="1.4" opacity="0.7"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.56}" ry="${ry * 0.56}" fill="none" stroke="${teal}" stroke-width="3.5"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.36}" ry="${ry * 0.36}" fill="none" stroke="${teal}" stroke-width="2"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.2}" ry="${ry * 0.2}" fill="none" stroke="#d8fff8" stroke-width="2"/>` +
    `<path d="${spokes}" stroke="${teal}" stroke-width="1.4" opacity="0.8"/>` +
    glyphs + marks +
    '</g>'
  );
}

// The red-cloaked caster with a raised staff, feet at (x, y). About 110 tall at s = 1.
export function caster(x: number, y: number, s = 1): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    '<path d="M-6,-30 L-14,0 L20,0 L12,-34 Z" fill="#f3e3cf"/>' +
    '<path d="M-10,-92 C4,-104 22,-96 20,-78 C34,-60 30,-36 22,-22 L-40,-30 C-52,-34 -56,-42 -58,-50 C-36,-52 -22,-66 -10,-92 Z" fill="#c8322e"/>' +
    '<path d="M-10,-92 C4,-104 22,-96 20,-78 L4,-70 C-2,-76 -8,-84 -10,-92 Z" fill="#8e1f2a"/>' +
    '<path d="M-22,-56 l8,-10 l8,10 l-8,10 Z" fill="none" stroke="#f8bf2c" stroke-width="2"/>' +
    '<path d="M22,-8 L52,-128" stroke="#6b4a2e" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M52,-146 L62,-130 L52,-116 L42,-130 Z" fill="#e8fff8" stroke="#ffd75a" stroke-width="3" filter="url(#glow)"/>' +
    '<path d="M-14,0 h14 M8,0 h14" stroke="#33283d" stroke-width="6" stroke-linecap="round"/>' +
    '</g>'
  );
}

// Four-point sparkles scattered in a box.
export function sparkles(x: number, y: number, w: number, h: number, count: number, color: string = UI.glowGold, seed = 9): string {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < count; i++) {
    const sx = x + r() * w;
    const sy = y + r() * h;
    const u = 4 + r() * 8;
    s += `<path d="M${sx.toFixed(1)},${(sy - u).toFixed(1)} l${(u * 0.25).toFixed(1)},${(u * 0.75).toFixed(1)} l${(u * 0.75).toFixed(1)},${(u * 0.25).toFixed(1)} l${(-u * 0.75).toFixed(1)},${(u * 0.25).toFixed(1)} l${(-u * 0.25).toFixed(1)},${(u * 0.75).toFixed(1)} l${(-u * 0.25).toFixed(1)},${(-u * 0.75).toFixed(1)} l${(-u * 0.75).toFixed(1)},${(-u * 0.25).toFixed(1)} l${(u * 0.75).toFixed(1)},${(-u * 0.25).toFixed(1)} Z" fill="${color}"/>`;
  }
  return s;
}
