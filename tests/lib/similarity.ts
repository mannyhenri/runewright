import { PNG } from 'pngjs';

// Both images are box-averaged down to a coarse grid, then compared channel by channel.
// 1 means identical at that grid, 0 means opposite. This measures layout and color placement,
// not fine detail.
export const GRID_W = 96;
export const GRID_H = 54;

function downscale(png: PNG): Float64Array {
  const out = new Float64Array(GRID_W * GRID_H * 3);
  const counts = new Uint32Array(GRID_W * GRID_H);
  for (let y = 0; y < png.height; y++) {
    const gy = Math.min(GRID_H - 1, Math.floor((y * GRID_H) / png.height));
    for (let x = 0; x < png.width; x++) {
      const gx = Math.min(GRID_W - 1, Math.floor((x * GRID_W) / png.width));
      const i = (y * png.width + x) * 4;
      const o = (gy * GRID_W + gx) * 3;
      out[o] += png.data[i];
      out[o + 1] += png.data[i + 1];
      out[o + 2] += png.data[i + 2];
      counts[gy * GRID_W + gx]++;
    }
  }
  for (let c = 0; c < counts.length; c++) {
    const n = counts[c] || 1;
    out[c * 3] /= n;
    out[c * 3 + 1] /= n;
    out[c * 3 + 2] /= n;
  }
  return out;
}

export function similarity(a: Buffer, b: Buffer): number {
  const da = downscale(PNG.sync.read(a));
  const db = downscale(PNG.sync.read(b));
  let sum = 0;
  for (let i = 0; i < da.length; i++) sum += Math.abs(da[i] - db[i]);
  return 1 - sum / da.length / 255;
}
