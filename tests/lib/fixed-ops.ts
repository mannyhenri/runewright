// Shared by the big-integer reference test and the Node-versus-browser digest: for every
// operation the fixed package exports, how to draw random inputs and how to call it.
// This file is test code, so it may use ordinary numbers freely.
import * as fixed from '../../packages/fixed/src/index';
import { FixedError, Rng, type Rem } from '../../packages/fixed/src/index';

export const I32_MAX = 2147483647;
export const I32_MIN = -2147483648;

/** Test-side generator (mulberry32). Deliberately not the engine's own generator. */
export class Rand {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  u32(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  below(n: number): number {
    return this.u32() % n;
  }
}

const EDGES = [
  0, 1, -1, 2, -2, 3, I32_MAX, I32_MIN, 65536, -65536, 65535, 32767, -32768, 32768, 46340, 46341,
  0x40000000, -0x40000000, 0x7fff0000, 0x0000ffff, 256, 255,
];

/** Any int32: uniform, small, near an edge, near a power of two, or of random bit length. */
export function int32(r: Rand): number {
  switch (r.u32() & 7) {
    case 0:
    case 1:
    case 2:
      return r.u32() | 0;
    case 3:
      return r.below(2049) - 1024;
    case 4:
      return (EDGES[r.below(EDGES.length)] + r.below(5) - 2) | 0;
    case 5: {
      const p = ((1 << r.below(32)) + r.below(3) - 1) | 0;
      return (r.u32() & 1) === 0 ? p : -p | 0;
    }
    case 6:
      return (r.u32() | 0) >> r.below(32);
    default:
      return r.below(0x200001) - 0x100000;
  }
}

/** An int32 whose bit length is uniform, so products and quotients land on both sides of overflow. */
export function scaled(r: Rand): number {
  return r.below(4) === 0 ? int32(r) : (r.u32() | 0) >> r.below(32);
}

function mostlyNonNegative(r: Rand): number {
  const v = scaled(r);
  return r.below(10) === 0 ? v : v & I32_MAX;
}

export interface OpSpec {
  gen: (r: Rand) => number[];
  /** Calls the operation. May throw FixedError. A second result goes in out.rem. */
  run: (a: number[], out: Rem) => number;
}

function rngAt(seed: number, skip: number): Rng {
  const g = new Rng(seed);
  for (let i = 0; i < skip; i++) g.nextU32();
  return g;
}

const f = fixed;

export const OPS: Record<string, OpSpec> = {
  add: { gen: (r) => [int32(r), int32(r)], run: (a) => f.add(a[0], a[1]) },
  sub: { gen: (r) => [int32(r), int32(r)], run: (a) => f.sub(a[0], a[1]) },
  neg: { gen: (r) => [int32(r)], run: (a) => f.neg(a[0]) },
  abs: { gen: (r) => [int32(r)], run: (a) => f.abs(a[0]) },
  addSat: { gen: (r) => [int32(r), int32(r)], run: (a) => f.addSat(a[0], a[1]) },
  subSat: { gen: (r) => [int32(r), int32(r)], run: (a) => f.subSat(a[0], a[1]) },
  mulInt: { gen: (r) => [scaled(r), scaled(r)], run: (a) => f.mulInt(a[0], a[1]) },
  divInt: { gen: (r) => [int32(r), scaled(r)], run: (a, o) => f.divInt(a[0], a[1], o) },
  mulDiv: { gen: (r) => [scaled(r), scaled(r), scaled(r)], run: (a, o) => f.mulDiv(a[0], a[1], a[2], o) },
  fromInt: { gen: (r) => [scaled(r)], run: (a) => f.fromInt(a[0]) },
  floorToInt: { gen: (r) => [int32(r)], run: (a) => f.floorToInt(a[0]) },
  mul: { gen: (r) => [scaled(r), scaled(r)], run: (a, o) => f.mul(a[0], a[1], o) },
  div: { gen: (r) => [scaled(r), scaled(r)], run: (a, o) => f.div(a[0], a[1], o) },
  sqrt: { gen: (r) => [mostlyNonNegative(r)], run: (a) => f.sqrt(a[0]) },
  lerp: {
    gen: (r) => [int32(r), int32(r), r.below(8) === 0 ? int32(r) : r.below(65537)],
    run: (a) => f.lerp(a[0], a[1], a[2]),
  },
  isqrt: { gen: (r) => [mostlyNonNegative(r)], run: (a) => f.isqrt(a[0]) },
  hypot: { gen: (r) => [int32(r), int32(r)], run: (a) => f.hypot(a[0], a[1]) },
  clamp: {
    gen: (r) => {
      const v = int32(r);
      const p = int32(r);
      const q = int32(r);
      return r.below(8) === 0 ? [v, p, q] : [v, Math.min(p, q), Math.max(p, q)];
    },
    run: (a) => f.clamp(a[0], a[1], a[2]),
  },
  sin: { gen: (r) => [int32(r)], run: (a) => f.sin(a[0]) },
  cos: { gen: (r) => [int32(r)], run: (a) => f.cos(a[0]) },
  atan2: { gen: (r) => [scaled(r), scaled(r)], run: (a) => f.atan2(a[0], a[1]) },
  hash32: { gen: (r) => [int32(r)], run: (a) => f.hash32(a[0]) },
  hashCoords: { gen: (r) => [int32(r), int32(r), int32(r)], run: (a) => f.hashCoords(a[0], a[1], a[2]) },
  seedFromText: {
    gen: (r) => Array.from({ length: r.below(9) }, () => (r.below(4) === 0 ? r.below(65536) : 32 + r.below(95))),
    run: (a) => f.seedFromText(String.fromCharCode(...a)),
  },
  'Rng.nextU32': { gen: (r) => [int32(r), r.below(16)], run: (a) => rngAt(a[0], a[1]).nextU32() },
  'Rng.nextFx': { gen: (r) => [int32(r), r.below(16)], run: (a) => rngAt(a[0], a[1]).nextFx() },
  'Rng.nextInt': {
    gen: (r) => [int32(r), r.below(8) === 0 ? int32(r) : (scaled(r) & I32_MAX) + 1],
    run: (a) => new Rng(a[0]).nextInt(a[1]),
  },
  'Rng.nextRange': {
    gen: (r) => {
      const p = int32(r);
      const q = int32(r);
      return r.below(8) === 0 ? [int32(r), p, q] : [int32(r), Math.min(p, q), Math.max(p, q)];
    },
    run: (a) => new Rng(a[0]).nextRange(a[1], a[2]),
  },
  // value: the child's first output. rem: the parent's next output, which a fork must not disturb.
  'Rng.fork': {
    gen: (r) => [int32(r), int32(r), r.below(8)],
    run: (a, o) => {
      const parent = rngAt(a[0], a[2]);
      const child = parent.fork(a[1]);
      o.rem = parent.nextU32();
      return child.nextU32();
    },
  },
  'Rng.getState': {
    gen: (r) => [int32(r), r.below(16), r.below(4)],
    run: (a) => rngAt(a[0], a[1]).getState()[a[2]],
  },
  // value: the restored copy's next output. rem: the original's next output. They must agree.
  'Rng.restore': {
    gen: (r) => [int32(r), r.below(16)],
    run: (a, o) => {
      const g = rngAt(a[0], a[1]);
      const copy = Rng.restore(g.getState());
      o.rem = g.nextU32();
      return copy.nextU32();
    },
  },
};

/** Every operation a module exports: plain functions by name, class methods as Class.method. */
export function exportedOperations(mod: Record<string, unknown>): string[] {
  const names: string[] = [];
  for (const [name, value] of Object.entries(mod)) {
    if (typeof value !== 'function') continue;
    const proto = (value as { prototype?: object }).prototype;
    const isClass = /^class\b/.test(Function.prototype.toString.call(value));
    if (!isClass) {
      names.push(name);
      continue;
    }
    if (proto instanceof Error) continue;
    for (const m of Object.getOwnPropertyNames(proto)) if (m !== 'constructor') names.push(`${name}.${m}`);
    for (const m of Object.getOwnPropertyNames(value)) {
      if (!['length', 'name', 'prototype'].includes(m)) names.push(`${name}.${m}`);
    }
  }
  return names.sort();
}

export function exportedConstants(mod: Record<string, unknown>): string[] {
  return Object.entries(mod)
    .filter(([, v]) => typeof v !== 'function')
    .map(([k]) => k)
    .sort();
}

export const REM_UNSET = 0x5eedbead | 0;

export interface Outcome {
  value: number;
  rem: number;
  /** '' when the call returned, otherwise the FixedError code. */
  error: string;
}

const slot: Rem = { rem: 0 };

export function evaluate(spec: OpSpec, args: number[], o: Outcome): void {
  slot.rem = REM_UNSET;
  try {
    o.value = spec.run(args, slot);
    o.rem = slot.rem;
    o.error = '';
  } catch (e) {
    if (!(e instanceof FixedError)) throw e;
    o.value = 0;
    o.rem = 0;
    o.error = e.code;
  }
}

export function seedOf(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * Runs every operation on n deterministic inputs and folds each outcome (value, remainder,
 * error and a negative-zero flag) into one hash per operation. Node and the browser must agree.
 */
export function fixedDigest(n: number): Record<string, string> {
  const result: Record<string, string> = {};
  const o: Outcome = { value: 0, rem: 0, error: '' };
  for (const name of Object.keys(OPS).sort()) {
    const spec = OPS[name];
    const r = new Rand(seedOf(name));
    let h = 0x811c9dc5;
    for (let k = 0; k < n; k++) {
      evaluate(spec, spec.gen(r), o);
      h = Math.imul(h ^ (o.value | 0), 0x01000193);
      h = Math.imul(h ^ (o.value > I32_MAX ? 1 : 0) ^ (Object.is(o.value, -0) ? 2 : 0), 0x01000193);
      h = Math.imul(h ^ (o.rem | 0), 0x01000193);
      h = Math.imul(h ^ seedOf(o.error), 0x01000193);
    }
    result[name] = (h >>> 0).toString(16).padStart(8, '0');
  }
  return result;
}
