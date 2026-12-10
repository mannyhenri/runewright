// Small helpers for writing SVG markup as strings.

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface TextOpts {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number | string;
  italic?: boolean;
  spacing?: number;
  opacity?: number;
  attrs?: string;
}

// y is the baseline.
export function text(x: number, y: number, s: string, o: TextOpts = {}): string {
  const a = [
    `x="${x}"`, `y="${y}"`, `font-size="${o.size ?? 20}"`, `fill="${o.fill ?? '#f8e8c6'}"`,
    o.anchor && o.anchor !== 'start' ? `text-anchor="${o.anchor}"` : '',
    o.weight ? `font-weight="${o.weight}"` : '',
    o.italic ? 'font-style="italic"' : '',
    o.spacing ? `letter-spacing="${o.spacing}"` : '',
    o.opacity !== undefined ? `opacity="${o.opacity}"` : '',
    o.attrs ?? '',
  ].filter(Boolean).join(' ');
  return `<text ${a}>${esc(s)}</text>`;
}

export function g(inner: string, attrs = ''): string {
  return `<g ${attrs}>${inner}</g>`;
}

export function at(x: number, y: number, inner: string, scale = 1, attrs = ''): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" ${attrs}>${inner}</g>`;
}

// A small deterministic generator for scattering decoration. Drawing only.
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
