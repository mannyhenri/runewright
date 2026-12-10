// Whole-number arithmetic on 32-bit signed integers. Every operation either returns the exact
// answer or throws FixedError; none wraps. Inputs must be int32 values.
import { FixedError } from './errors';
import { divFloor53, divTrunc32, mul53 } from './exact';
import { HI, LO, smulWide, umulWide } from './wide';

export const I32_MAX = 2147483647;
export const I32_MIN = -2147483648;

/**
 * Where an operation puts what did not fit in its result. The slot is required, not optional,
 * so a caller cannot drop a remainder without writing code that says so.
 */
export interface Rem {
  rem: number;
}

export function add(a: number, b: number): number {
  const s = a + b;
  if (s > I32_MAX || s < I32_MIN) throw new FixedError('overflow', 'add');
  return s;
}

export function sub(a: number, b: number): number {
  const s = a - b;
  if (s > I32_MAX || s < I32_MIN) throw new FixedError('overflow', 'sub');
  return s;
}

export function neg(a: number): number {
  if (a === I32_MIN) throw new FixedError('overflow', 'neg');
  return 0 - a;
}

export function abs(a: number): number {
  if (a === I32_MIN) throw new FixedError('overflow', 'abs');
  return a < 0 ? 0 - a : a;
}

/** a + b, held at the nearest end of the int32 range instead of overflowing. */
export function addSat(a: number, b: number): number {
  const s = a + b;
  return s > I32_MAX ? I32_MAX : s < I32_MIN ? I32_MIN : s;
}

/** a - b, held at the nearest end of the int32 range instead of overflowing. */
export function subSat(a: number, b: number): number {
  const s = a - b;
  return s > I32_MAX ? I32_MAX : s < I32_MIN ? I32_MIN : s;
}

/** Exact product of two integers. */
export function mulInt(a: number, b: number): number {
  smulWide(a, b);
  if (HI !== LO >> 31) throw new FixedError('overflow', 'mulInt');
  return LO;
}

/** a = result * b + out.rem, with 0 <= out.rem < |b|. */
export function divInt(a: number, b: number, out: Rem): number {
  if (b === 0) throw new FixedError('divide-by-zero', 'divInt');
  if (a === I32_MIN && b === -1) throw new FixedError('overflow', 'divInt');
  let q = divTrunc32(a, b);
  let r = a % b;
  if (r < 0) {
    if (b > 0) {
      q -= 1;
      r += b;
    } else {
      q += 1;
      r -= b;
    }
  }
  out.rem = r | 0;
  return q;
}

// Registers for the unsigned long division below.
let Q = 0;
let R = 0;
let Q_TOO_BIG = false;

/** Unsigned (hi, lo) / d for 1 <= d <= 2^31, one 16-bit digit at a time. */
function longDivide(hi: number, lo: number, d: number): void {
  let cur = hi >>> 16;
  const q3 = divFloor53(cur, d);
  cur = mul53(cur % d, 65536) + (hi & 0xffff);
  const q2 = divFloor53(cur, d);
  cur = mul53(cur % d, 65536) + (lo >>> 16);
  const q1 = divFloor53(cur, d);
  cur = mul53(cur % d, 65536) + (lo & 0xffff);
  Q_TOO_BIG = (q3 | q2) !== 0;
  Q = mul53(q1, 65536) + divFloor53(cur, d);
  R = cur % d;
}

/**
 * Turns the unsigned quotient and remainder in Q and R into the signed answer with a remainder
 * that is never negative, given the signs of the dividend and divisor and the divisor's size.
 */
function finish(negative: boolean, negativeDivisor: boolean, size: number, op: string, out: Rem): number {
  if (Q_TOO_BIG) throw new FixedError('overflow', op);
  let q = Q;
  let r = R;
  if (negative) {
    if (r === 0) {
      q = negativeDivisor ? q : 0 - q;
    } else {
      q = negativeDivisor ? q + 1 : 0 - q - 1;
      r = size - r;
    }
  } else if (negativeDivisor) {
    q = 0 - q;
  }
  if (q > I32_MAX || q < I32_MIN) throw new FixedError('overflow', op);
  out.rem = r;
  return q;
}

/** a * b = result * c + out.rem, with 0 <= out.rem < |c|. The product is formed in 64 bits. */
export function mulDiv(a: number, b: number, c: number, out: Rem): number {
  if (c === 0) throw new FixedError('divide-by-zero', 'mulDiv');
  const size = c < 0 ? 0 - c : c;
  umulWide(a < 0 ? 0 - a : a, b < 0 ? 0 - b : b);
  longDivide(HI, LO, size);
  return finish(a < 0 !== b < 0, c < 0, size, 'mulDiv', out);
}

/** a * 2^bits = result * b + out.rem, with 0 <= out.rem < |b|, for 0 <= bits <= 21. */
export function shiftDiv(a: number, bits: number, b: number, op: string, out: Rem): number {
  const size = b < 0 ? 0 - b : b;
  const n = mul53(a < 0 ? 0 - a : a, 1 << bits);
  Q_TOO_BIG = false;
  Q = divFloor53(n, size);
  R = n % size;
  return finish(a < 0, b < 0, size, op, out);
}
