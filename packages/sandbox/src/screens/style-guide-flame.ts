// Flat layered flames shared by the style guide's fire sample and its burning creatures.

export const FLAME = { red: '#e8473a', orange: '#f9813a', gold: '#f8bf2c', core: '#fde6b6' };

// A tongue's base is centered on (x, y); its hooked tip is at (x + lean, y - h).
export type Tongue = [x: number, y: number, w: number, h: number, lean: number];

function tongue([x, y, w, h, lean]: Tongue, k: number): string {
  const hw = (w * k) / 2;
  const hh = h * k;
  const tx = x + lean * k;
  return (
    `M${x - hw},${y} C${x - hw * 1.5},${y - hh * 0.5} ${tx - hw * 0.9},${y - hh * 0.62} ${tx},${y - hh} ` +
    `C${tx - hw * 0.35},${y - hh * 0.66} ${x + hw * 1.7},${y - hh * 0.55} ${x + hw},${y} Z`
  );
}

// Red tongues, then the same tongues smaller in orange, gold and a pale core.
export function fire(tongues: Tongue[]): string {
  const layer = (k: number, color: string) => `<path d="${tongues.map((t) => tongue(t, k)).join(' ')}" fill="${color}"/>`;
  return layer(1, FLAME.red) + layer(0.76, FLAME.orange) + layer(0.52, FLAME.gold) + layer(0.27, FLAME.core);
}
