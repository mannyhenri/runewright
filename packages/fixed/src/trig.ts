// Sine, cosine and arctangent on whole-number angles: 65536 angle units make one full turn.
// The lookup tables are computed once, at load, with big-integer series, so they are the same
// on every machine. No floating point is involved at any stage.
import { divFloor53, mul53 } from './exact';

/** Angle units in one full turn. */
export const TURN = 65536;
/** sin and cos are within this many units of the last place (1/65536) of the true value. */
export const SIN_MAX_ERROR_ULPS = 1;
/** atan2 is within this many angle units of the true direction. */
export const ATAN2_MAX_ERROR_UNITS = 1;

const Q = 60n;
/** pi with 60 fractional bits, rounded down. */
const PI_Q60 = 0x3243f6a8885a308dn;

function sqrtBig(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/** sin(x) for x in Q60, by its Taylor series. */
function sinSeries(x: bigint): bigint {
  const x2 = (x * x) >> Q;
  let term = x;
  let sum = x;
  for (let k = 1n; term !== 0n; k++) {
    term = -((term * x2) >> Q) / (2n * k * (2n * k + 1n));
    sum += term;
  }
  return sum;
}

/** atan(t) for 0 <= t <= 1 in Q60: two half-angle steps, then the Taylor series. */
function atanSeries(t: bigint): bigint {
  const one = 1n << Q;
  let u = t;
  for (let i = 0; i < 2; i++) u = (u << Q) / (one + sqrtBig((one << Q) + u * u));
  const u2 = (u * u) >> Q;
  let power = u;
  let sum = u;
  for (let k = 1n; power !== 0n; k++) {
    power = (power * u2) >> Q;
    sum += k % 2n === 1n ? -(power / (2n * k + 1n)) : power / (2n * k + 1n);
  }
  return sum << 2n;
}

const STEPS = 1024;

/** sin of each 1/1024 of a quarter turn, with 30 fractional bits. One spare entry at the end. */
const SIN_TABLE = new Int32Array(STEPS + 2);
/** atan(i / 1024) in angle units with 16 fractional bits. One spare entry at the end. */
const ATAN_TABLE = new Int32Array(STEPS + 2);

for (let i = 0; i <= STEPS; i++) {
  const s = sinSeries((PI_Q60 * BigInt(i)) >> 11n);
  SIN_TABLE[i] = Number((s + (1n << 29n)) >> 30n);
  // An angle of a radians is a * 2^15 / pi units, so with 16 fractional bits a * 2^31 / pi.
  const a = atanSeries((BigInt(i) << Q) >> 10n);
  ATAN_TABLE[i] = Number(((a << 32n) / PI_Q60 + 1n) >> 1n);
}
SIN_TABLE[STEPS] = 1 << 30;
ATAN_TABLE[STEPS] = 1 << 29;
SIN_TABLE[STEPS + 1] = SIN_TABLE[STEPS];
ATAN_TABLE[STEPS + 1] = ATAN_TABLE[STEPS];

/**
 * Sine of an angle given in 1/65536 of a turn (any int32; it wraps every turn).
 * Returns a fixed-point value from -ONE to ONE, within SIN_MAX_ERROR_ULPS of the true value.
 */
export function sin(angle: number): number {
  const a = angle & 0xffff;
  const q = a & 0x3fff;
  const p = (a & 0x4000) !== 0 ? 16384 - q : q;
  const i = p >> 4;
  const base = SIN_TABLE[i];
  const v = (base + (Math.imul(SIN_TABLE[i + 1] - base, p & 15) >> 4) + 8192) >> 14;
  return (a & 0x8000) !== 0 ? 0 - v : v;
}

/** Cosine of an angle given in 1/65536 of a turn. Same bound as sin. */
export function cos(angle: number): number {
  return sin((angle & 0xffff) + 16384);
}

/**
 * The direction of the vector (x, y) as an angle from 0 to 65535, counter-clockwise from +x,
 * within ATAN2_MAX_ERROR_UNITS of the true direction. atan2(0, 0) is 0.
 */
export function atan2(y: number, x: number): number {
  const ax = x < 0 ? 0 - x : x;
  const ay = y < 0 ? 0 - y : y;
  const big = ax > ay ? ax : ay;
  if (big === 0) return 0;
  const small = ax > ay ? ay : ax;
  const t = divFloor53(mul53(small, 65536), big);
  const i = t >> 6;
  const base = ATAN_TABLE[i];
  let angle = (base + (Math.imul(ATAN_TABLE[i + 1] - base, t & 63) >> 6) + 32768) >> 16;
  if (ay > ax) angle = 16384 - angle;
  if (x < 0) angle = 32768 - angle;
  if (y < 0) angle = 65536 - angle;
  return angle & 0xffff;
}
