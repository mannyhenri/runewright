// Fixed-point values: a signed 32-bit integer holding a number scaled by 2^16.
// Range -32768 to just under 32768, in steps of 1/65536.
import { FixedError } from './errors';
import { divFloor53, mul53 } from './exact';
import { type Rem, shiftDiv } from './int';
import { isqrt } from './math';
import { HI, LO, smulWide } from './wide';

/** Number of fractional bits in a fixed-point value. */
export const FRAC_BITS = 16;
/** The fixed-point value 1. */
export const ONE = 65536;

/** The whole number n as a fixed-point value. */
export function fromInt(n: number): number {
  if (n > 32767 || n < -32768) throw new FixedError('overflow', 'fromInt');
  return n << FRAC_BITS;
}

/** The whole part of x, rounded toward minus infinity. */
export function floorToInt(x: number): number {
  return x >> FRAC_BITS;
}

/** a * b = result * 2^16 + out.rem, with 0 <= out.rem < 2^16. */
export function mul(a: number, b: number, out: Rem): number {
  smulWide(a, b);
  if (HI > 32767 || HI < -32768) throw new FixedError('overflow', 'mul');
  out.rem = LO & 0xffff;
  return (HI << 16) | (LO >>> 16);
}

/** a * 2^16 = result * b + out.rem, with 0 <= out.rem < |b|. */
export function div(a: number, b: number, out: Rem): number {
  if (b === 0) throw new FixedError('divide-by-zero', 'div');
  return shiftDiv(a, FRAC_BITS, b, 'div', out);
}

/**
 * Square root of a fixed-point value, rounded toward zero.
 * Error bound: 0 <= true root - result < 1/65536.
 */
export function sqrt(x: number): number {
  if (x < 0) throw new FixedError('domain', 'sqrt');
  // floor(sqrt(x * 2^16)) lies in [r * 256, (r + 1) * 256) for r = floor(sqrt(x)).
  const n = mul53(x, ONE);
  let r = isqrt(x) << 8;
  for (let bit = 128; bit !== 0; bit >>= 1) {
    const c = r + bit;
    if (mul53(c, c) <= n) r = c;
  }
  return r;
}

/**
 * The value a fraction t of the way from a to b, t from 0 to ONE inclusive:
 * a + floor((b - a) * t / 2^16). Always lies between a and b, so it cannot overflow.
 */
export function lerp(a: number, b: number, t: number): number {
  if (t < 0 || t > ONE) throw new FixedError('domain', 'lerp');
  const d = b - a;
  if (d >= 0) return a + divFloor53(mul53(d, t), ONE);
  return a - divFloor53(mul53(0 - d, t) + 65535, ONE);
}
