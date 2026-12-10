// Integer functions the physics needs, each with a stated error bound.
import { FixedError } from './errors';
import { I32_MAX } from './int';
import { HI, LO, umulWide } from './wide';

/** floor(sqrt(n)) for an integer n >= 0. Error bound: 0 <= true root - result < 1. */
export function isqrt(n: number): number {
  if (n < 0) throw new FixedError('domain', 'isqrt');
  let rest = n;
  let root = 0;
  let bit = 1 << 30;
  while (bit > rest) bit >>= 2;
  while (bit !== 0) {
    if (rest >= root + bit) {
      rest -= root + bit;
      root = (root >> 1) + bit;
    } else {
      root >>= 1;
    }
    bit >>= 2;
  }
  return root;
}

/**
 * floor(sqrt(x^2 + y^2)): the length of the vector (x, y), with the sum of squares held in
 * 64 bits. Error bound: 0 <= true length - result < 1. Throws if the length exceeds int32.
 */
export function hypot(x: number, y: number): number {
  umulWide(x < 0 ? 0 - x : x, x < 0 ? 0 - x : x);
  const xh = HI;
  const xl = LO;
  umulWide(y < 0 ? 0 - y : y, y < 0 ? 0 - y : y);
  let lo = xl + LO;
  let hi = xh + HI;
  if (lo > 0xffffffff) {
    lo -= 4294967296;
    hi += 1;
  }
  // The largest r with r^2 <= (hi, lo), found one bit at a time from the top.
  let r = 0;
  for (let bit = 2147483648; bit >= 1; bit = bit >>> 1) {
    const c = r + bit;
    umulWide(c, c);
    if (HI < hi || (HI === hi && LO <= lo)) r = c;
    if (bit === 1) break;
  }
  if (r > I32_MAX) throw new FixedError('overflow', 'hypot');
  return r;
}

/** v held within lo..hi. */
export function clamp(v: number, lo: number, hi: number): number {
  if (lo > hi) throw new FixedError('domain', 'clamp');
  return v < lo ? lo : v > hi ? hi : v;
}
