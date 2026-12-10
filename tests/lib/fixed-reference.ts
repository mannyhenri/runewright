// Exact big-integer references for every operation of the fixed package. Written from the
// stated meaning of each operation, not from its implementation: unbounded integers, no limbs.
import type { Outcome } from './fixed-ops';

const MIN = -(2n ** 31n);
const MAX = 2n ** 31n - 1n;
const M32 = 0xffffffffn;
const ONE = 65536n;

type Want = { v: bigint; r?: bigint } | 'overflow' | 'divide-by-zero' | 'domain';
export type Check = (args: number[], o: Outcome) => string | null;

const inRange = (v: bigint): boolean => v >= MIN && v <= MAX;
const ranged = (v: bigint, r?: bigint): Want => (inRange(v) ? { v, r } : 'overflow');
const absBig = (v: bigint): bigint => (v < 0n ? -v : v);

function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
}

/** Quotient and remainder with 0 <= r < |b|. */
function euclid(a: bigint, b: bigint): { q: bigint; r: bigint } {
  let r = a % b;
  if (r < 0n) r += absBig(b);
  return { q: (a - r) / b, r };
}

function isqrtBig(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

function exact(fn: (a: bigint[]) => Want): Check {
  return (args, o) => {
    const want = fn(args.map(BigInt));
    if (typeof want === 'string') return o.error === want ? null : `expected ${want}, got ${describe(o)}`;
    if (o.error !== '') return `expected ${want.v}, got error ${o.error}`;
    if (o.value !== Number(want.v) || Object.is(o.value, -0)) return `expected ${want.v}, got ${describe(o)}`;
    if (want.r !== undefined && (o.rem !== Number(want.r) || Object.is(o.rem, -0))) {
      return `expected remainder ${want.r}, got ${describe(o)}`;
    }
    return null;
  };
}

function describe(o: Outcome): string {
  if (o.error) return `error ${o.error}`;
  return `${Object.is(o.value, -0) ? '-0' : o.value} (rem ${o.rem})`;
}

/** Adds an explicit reconstruction identity on top of an exact reference. */
function rebuilds(base: Check, whole: (a: bigint[]) => bigint, divisor: (a: bigint[]) => bigint): Check {
  return (args, o) => {
    const failed = base(args, o);
    if (failed || o.error) return failed;
    const a = args.map(BigInt);
    const d = divisor(a);
    const r = BigInt(o.rem);
    if (r < 0n || r >= absBig(d)) return `remainder ${r} is outside 0 <= r < ${absBig(d)}`;
    if (BigInt(o.value) * d + r !== whole(a)) return `result*${d} + ${r} does not rebuild ${whole(a)}`;
    return null;
  };
}

// ---------------------------------------------------------------------------------------------
// Trigonometry reference: pi by Machin's formula and sine by Taylor series at 128 fractional bits.

const F = 128n;

function atanInverse(n: bigint, bits: bigint): bigint {
  let term = (1n << bits) / n;
  let sum = term;
  const n2 = n * n;
  for (let k = 1n; term !== 0n; k++) {
    term /= n2;
    sum += k % 2n === 1n ? -(term / (2n * k + 1n)) : term / (2n * k + 1n);
  }
  return sum;
}

const PI = (16n * atanInverse(5n, F + 16n) - 4n * atanInverse(239n, F + 16n)) >> 16n;

const sinCache: (bigint | undefined)[] = new Array(65536);

/** sin(2*pi*a/65536) as a signed value with 64 fractional bits. */
export function sinRef(a: number): bigint {
  const a16 = a & 0xffff;
  const hit = sinCache[a16];
  if (hit !== undefined) return hit;
  const quad = a16 >> 14;
  const q = a16 & 0x3fff;
  const p = BigInt(quad & 1 ? 16384 - q : q);
  const x = (PI * p) / 32768n;
  const x2 = (x * x) >> F;
  let term = x;
  let sum = x;
  for (let k = 1n; term !== 0n; k++) {
    term = -((term * x2) >> F) / (2n * k * (2n * k + 1n));
    sum += term;
  }
  const v = (quad < 2 ? sum : -sum) >> 64n;
  sinCache[a16] = v;
  return v;
}

export const cosRef = (a: number): bigint => sinRef(a + 16384);

/** Largest errors seen, kept so the test can report what was measured. */
export const measured = { sinMaxErrorQ64: 0n, cosMaxErrorQ64: 0n };

function trig(ref: (a: number) => bigint, key: 'sinMaxErrorQ64' | 'cosMaxErrorQ64'): Check {
  return (args, o) => {
    if (o.error) return `unexpected error ${o.error}`;
    if (Object.is(o.value, -0)) return 'returned -0';
    const err = absBig((BigInt(o.value) << 48n) - ref(args[0]));
    if (err > measured[key]) measured[key] = err;
    // Stated bound: within one unit of the last place (1/65536) of the true value.
    return err <= 1n << 48n ? null : `off by ${Number(err) / 2 ** 48} ulp at angle ${args[0]}`;
  };
}

/** atan2 is right when the true direction lies within one angle unit either side of the answer. */
const atan2Check: Check = (args, o) => {
  if (o.error) return `unexpected error ${o.error}`;
  const a = o.value;
  if (!Number.isInteger(a) || a < 0 || a > 65535 || Object.is(a, -0)) return `angle ${a} is outside 0..65535`;
  const y = BigInt(args[0]);
  const x = BigInt(args[1]);
  if (x === 0n && y === 0n) return a === 0 ? null : `atan2(0, 0) must be 0, got ${a}`;
  const cross = (k: number): bigint => cosRef(k) * y - sinRef(k) * x;
  if (cosRef(a) * x + sinRef(a) * y <= 0n) return `angle ${a} points away from (${x}, ${y})`;
  if (cross(a - 1) < 0n || cross(a + 1) > 0n) return `angle ${a} is more than one unit from (${x}, ${y})`;
  return null;
};

// ---------------------------------------------------------------------------------------------
// Hashes and the random generator, restated over unbounded integers.

function hash32Big(x: bigint): bigint {
  let h = x & M32;
  h ^= h >> 16n;
  h = (h * 0x85ebca6bn) & M32;
  h ^= h >> 13n;
  h = (h * 0xc2b2ae35n) & M32;
  h ^= h >> 16n;
  return h;
}

const rotl = (v: bigint, k: bigint): bigint => ((v << k) | (v >> (32n - k))) & M32;

export class BigRng {
  s: bigint[] = [];
  constructor(seed: bigint) {
    let state = seed & M32;

    for (let i = 0; i < 4; i++) {
      state = (state + 0x9e3779b9n) & M32;
      let z = state;
      z ^= z >> 16n;
      z = (z * 0x21f0aaadn) & M32;
      z ^= z >> 15n;
      z = (z * 0x735a2d97n) & M32;
      z ^= z >> 15n;
      this.s.push(z);
    }
    if (!this.s.some((w) => w !== 0n)) this.s[0] = 1n;
  }
  skip(n: bigint): this {
    for (let i = 0n; i < n; i++) this.next();
    return this;
  }
  next(): bigint {
    const s = this.s;
    const result = (rotl((s[1] * 5n) & M32, 7n) * 9n) & M32;
    const t = (s[1] << 9n) & M32;
    s[2] ^= s[0];
    s[3] ^= s[1];
    s[1] ^= s[2];
    s[0] ^= s[3];
    s[2] ^= t;
    s[3] = rotl(s[3], 11n);
    return result;
  }
  /** Uniform in 0..span-1 by rejection, span from 1 to 2^32. */
  below(span: bigint): bigint {
    const threshold = 2n ** 32n % span;
    for (;;) {
      const r = this.next();
      if (r >= threshold) return r % span;
    }
  }
  fork(label: bigint): BigRng {
    const child = new BigRng(0n);
    child.s = this.s.map((w, i) => hash32Big(w ^ hash32Big((label & M32) ^ ((BigInt(i + 1) * 0x9e3779b9n) & M32))));
    if (!child.s.some((w) => w !== 0n)) child.s[0] = 1n;
    return child;
  }
}

const at = (seed: bigint, skip: bigint): BigRng => new BigRng(seed).skip(skip);

export const REF: Record<string, Check> = {
  add: exact(([a, b]) => ranged(a + b)),
  sub: exact(([a, b]) => ranged(a - b)),
  neg: exact(([a]) => ranged(-a)),
  abs: exact(([a]) => ranged(absBig(a))),
  addSat: exact(([a, b]) => ({ v: a + b > MAX ? MAX : a + b < MIN ? MIN : a + b })),
  subSat: exact(([a, b]) => ({ v: a - b > MAX ? MAX : a - b < MIN ? MIN : a - b })),
  mulInt: exact(([a, b]) => ranged(a * b)),
  divInt: rebuilds(
    exact(([a, b]) => {
      if (b === 0n) return 'divide-by-zero';
      const { q, r } = euclid(a, b);
      return ranged(q, r);
    }),
    ([a]) => a,
    ([, b]) => b,
  ),
  mulDiv: rebuilds(
    exact(([a, b, c]) => {
      if (c === 0n) return 'divide-by-zero';
      const { q, r } = euclid(a * b, c);
      return ranged(q, r);
    }),
    ([a, b]) => a * b,
    ([, , c]) => c,
  ),
  fromInt: exact(([n]) => ranged(n * ONE)),
  floorToInt: exact(([x]) => ({ v: floorDiv(x, ONE) })),
  mul: rebuilds(
    exact(([a, b]) => {
      const q = floorDiv(a * b, ONE);
      return ranged(q, a * b - q * ONE);
    }),
    ([a, b]) => a * b,
    () => ONE,
  ),
  div: rebuilds(
    exact(([a, b]) => {
      if (b === 0n) return 'divide-by-zero';
      const { q, r } = euclid(a * ONE, b);
      return ranged(q, r);
    }),
    ([a]) => a * ONE,
    ([, b]) => b,
  ),
  sqrt: exact(([x]) => (x < 0n ? 'domain' : { v: isqrtBig(x * ONE) })),
  lerp: exact(([a, b, t]) => (t < 0n || t > ONE ? 'domain' : { v: a + floorDiv((b - a) * t, ONE) })),
  isqrt: exact(([n]) => (n < 0n ? 'domain' : { v: isqrtBig(n) })),
  hypot: exact(([x, y]) => ranged(isqrtBig(x * x + y * y))),
  clamp: exact(([v, lo, hi]) => (lo > hi ? 'domain' : { v: v < lo ? lo : v > hi ? hi : v })),
  sin: trig(sinRef, 'sinMaxErrorQ64'),
  cos: trig(cosRef, 'cosMaxErrorQ64'),
  atan2: atan2Check,
  hash32: exact(([x]) => ({ v: hash32Big(x) })),
  hashCoords: exact(([seed, x, y]) => ({ v: hash32Big(hash32Big(hash32Big(seed) ^ (x & M32)) ^ (y & M32)) })),
  seedFromText: exact((codes) => {
    let h = 0x811c9dc5n;
    for (const c of codes) h = ((h ^ c) * 0x01000193n) & M32;
    return { v: h };
  }),
  'Rng.nextU32': exact(([seed, skip]) => ({ v: at(seed, skip).next() })),
  'Rng.nextFx': exact(([seed, skip]) => ({ v: at(seed, skip).next() >> 16n })),
  // The stated domain is 1 <= bound <= 2^31 - 1: a bound must itself be an int32.
  'Rng.nextInt': exact(([seed, bound]) => (bound < 1n || bound > MAX ? 'domain' : { v: new BigRng(seed).below(bound) })),
  'Rng.nextRange': exact(([seed, lo, hi]) => (lo > hi ? 'domain' : { v: lo + new BigRng(seed).below(hi - lo + 1n) })),
  'Rng.fork': exact(([seed, label, skip]) => {
    const parent = at(seed, skip);
    const child = parent.fork(label);
    return { v: child.next(), r: parent.next() };
  }),
  'Rng.getState': exact(([seed, skip, k]) => ({ v: BigInt.asIntN(32, at(seed, skip).s[Number(k)]) })),
  'Rng.restore': exact(([seed, skip]) => {
    const v = at(seed, skip).next();
    return { v, r: v };
  }),
};
