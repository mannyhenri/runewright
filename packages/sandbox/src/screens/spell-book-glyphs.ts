// Small drawings used only by the spell book: spell diagrams, sparkles and button glyphs.

export type Point = [number, number];

export interface Diagram {
  nodes: Point[];
  // Pairs of node indexes joined by a straight line.
  edges: Array<[number, number]>;
  // Optional curved strokes, as path data around the diagram's center.
  curves?: string;
  // Optional small beads drawn without a ring.
  beads?: Point[];
}

// The line diagram shown beside each saved spell, in a box about 80 by 50 around its center.
export const DIAGRAMS: Record<string, Diagram> = {
  triangle: { nodes: [[0, -24], [-34, 18], [34, 18]], edges: [[0, 1], [1, 2], [2, 0]] },
  umbrella: {
    nodes: [[0, -22], [-30, 2], [30, 2], [0, 26]],
    edges: [[0, 3]],
    curves: 'M-30,2 Q-26,-20 0,-22 Q26,-20 30,2',
    beads: [[-19, -14], [19, -14], [-31, 14], [31, 14]],
  },
  cross: { nodes: [[0, -22], [0, 26], [-30, 2], [30, 2]], edges: [[0, 1], [2, 3], [2, 0], [0, 3]] },
  diamond: { nodes: [[-32, 0], [0, -20], [32, 0], [0, 20]], edges: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  peaks: {
    nodes: [[-38, 20], [-22, -8], [-6, 6], [4, -20], [20, 0], [36, 20]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
  },
  funnel: { nodes: [[-32, -18], [32, -18], [0, 22]], edges: [[0, 1], [1, 2], [2, 0]] },
  fork: { nodes: [[0, -22], [0, -4], [-32, 18], [32, 18]], edges: [[0, 1], [1, 2], [1, 3]] },
  line: { nodes: [[-40, 12], [0, 0], [38, -6]], edges: [[0, 1], [1, 2]] },
};

export function diagram(name: string, cx: number, cy: number, color: string, nodeFill: string): string {
  const d = DIAGRAMS[name];
  const lines = d.edges.map(([a, b]) => `M${d.nodes[a][0]},${d.nodes[a][1]} L${d.nodes[b][0]},${d.nodes[b][1]}`).join(' ');
  return (
    `<g transform="translate(${cx} ${cy})">` +
    `<path d="${lines} ${d.curves ?? ''}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
    d.nodes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${nodeFill}" stroke="${color}" stroke-width="3"/>`).join('') +
    (d.beads ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${color}"/>`).join('') +
    '</g>'
  );
}

// A four-point star with concave sides, r from center to tip.
export function fourStar(cx: number, cy: number, r: number, fill: string, stroke = 'none'): string {
  const k = r * 0.22;
  return (
    `<path d="M${cx},${cy - r} Q${cx + k},${cy - k} ${cx + r},${cy} Q${cx + k},${cy + k} ${cx},${cy + r} ` +
    `Q${cx - k},${cy + k} ${cx - r},${cy} Q${cx - k},${cy - k} ${cx},${cy - r} Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`
  );
}

// A water drop hanging from (x, y): the point is at the top.
export function hangingDrop(x: number, y: number, r: number, stroke: string, fill: string): string {
  return (
    `<path d="M${x},${y} C${x + r * 0.5},${y + r} ${x + r},${y + r * 1.3} ${x + r},${y + r * 2} A${r},${r} 0 0 1 ${x - r},${y + r * 2} C${x - r},${y + r * 1.3} ${x - r * 0.5},${y + r} ${x},${y} Z" ` +
    `fill="${fill}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/>`
  );
}

// Three chasing arrows in a triangle, the "waste heat" mark. Drawn in a 24 box around (cx, cy).
export function recycleGlyph(cx: number, cy: number, color: string): string {
  const arm = 'M-3,-7 L0,-12 L5.5,-2.5 M5.5,-2.5 l-4.6,0.2 M5.5,-2.5 l1.6,-4.3';
  return (
    `<g transform="translate(${cx} ${cy + 2}) scale(1.15)" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
    [0, 120, 240].map((a) => `<path d="${arm}" transform="rotate(${a})"/>`).join('') +
    '</g>'
  );
}

// A painter's palette with a brush across it, in a 44 box around (cx, cy).
export function paletteGlyph(cx: number, cy: number, color: string, dark: string): string {
  return (
    `<g transform="translate(${cx} ${cy})">` +
    `<path d="M-2,-18 C12,-20 22,-10 20,2 C19,9 12,8 8,7 C3,6 1,10 3,14 C5,19 -2,20 -8,18 C-19,14 -24,2 -18,-8 C-14,-14 -9,-17 -2,-18 Z" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>` +
    `<circle cx="-10" cy="-4" r="3" fill="${color}"/><circle cx="-1" cy="-10" r="3" fill="${color}"/><circle cx="-11" cy="7" r="3" fill="${color}"/>` +
    `<path d="M-14,22 L16,-14" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M-14,22 L4,0" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M6,-2 L18,-17" stroke="${color}" stroke-width="7" stroke-linecap="round"/>` +
    '</g>'
  );
}
