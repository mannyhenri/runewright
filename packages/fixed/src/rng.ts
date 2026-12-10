// Hashes and the seeded random generator. Everything random in the simulation comes from here,
// so one seed fixes the whole world.
import { FixedError } from './errors';
import { I32_MAX } from './int';

/** A well-mixed 32-bit hash of a 32-bit integer (the murmur3 finalizer). Returns 0..2^32-1. */
export function hash32(x: number): number {
  let h = x | 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * A hash of a seed and a grid position. Depends only on its three inputs, never on the order
 * in which positions are visited, so a world built from it is the same in any chunk order.
 */
export function hashCoords(seed: number, x: number, y: number): number {
  return hash32(hash32(hash32(seed) ^ x) ^ y);
}

/** Turns a seed phrase into a 32-bit seed (FNV-1a over the UTF-16 code units). */
export function seedFromText(text: string): number {
  let h = 0x811c9dc5 | 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function rotl(v: number, k: number): number {
  return (v << k) | (v >>> (32 - k));
}

/** Uniform whole number in 0..span-1 for 1 <= span <= 2^32, by rejection: no bias. */
function below(g: Rng, span: number): number {
  const threshold = 4294967296 % span;
  for (;;) {
    const r = g.nextU32();
    if (r >= threshold) return r % span;
  }
}

/** Seeded random generator (xoshiro128**). Same seed, same sequence, everywhere. */
export class Rng {
  private s0 = 0;
  private s1 = 0;
  private s2 = 0;
  private s3 = 0;

  constructor(seed: number) {
    let state = seed | 0;
    for (let i = 0; i < 4; i++) {
      state = (state + 0x9e3779b9) | 0;
      let z = state;
      z ^= z >>> 16;
      z = Math.imul(z, 0x21f0aaad);
      z ^= z >>> 15;
      z = Math.imul(z, 0x735a2d97);
      z ^= z >>> 15;
      if (i === 0) this.s0 = z;
      else if (i === 1) this.s1 = z;
      else if (i === 2) this.s2 = z;
      else this.s3 = z;
    }
    if ((this.s0 | this.s1 | this.s2 | this.s3) === 0) this.s0 = 1;
  }

  /** Next whole number, uniform in 0..2^32-1. */
  nextU32(): number {
    const result = Math.imul(rotl(Math.imul(this.s1, 5), 7), 9) >>> 0;
    const t = this.s1 << 9;
    this.s2 ^= this.s0;
    this.s3 ^= this.s1;
    this.s1 ^= this.s2;
    this.s0 ^= this.s3;
    this.s2 ^= t;
    this.s3 = rotl(this.s3, 11);
    return result;
  }

  /** Next fixed-point fraction, uniform in 0 <= value < ONE. */
  nextFx(): number {
    return this.nextU32() >>> 16;
  }

  /** Next whole number, uniform in 0..bound-1, for 1 <= bound <= 2^31-1. */
  nextInt(bound: number): number {
    if (bound < 1 || bound > I32_MAX) throw new FixedError('domain', 'Rng.nextInt');
    return below(this, bound);
  }

  /** Next whole number, uniform in lo..hi inclusive. */
  nextRange(lo: number, hi: number): number {
    if (lo > hi) throw new FixedError('domain', 'Rng.nextRange');
    return lo + below(this, hi - lo + 1);
  }

  /**
   * A new independent generator for the given label. The parent is not advanced, so the order
   * in which forks are taken never changes what any of them produce.
   */
  fork(label: number): Rng {
    const child = new Rng(0);
    child.s0 = hash32(this.s0 ^ hash32(label ^ 0x9e3779b9)) | 0;
    child.s1 = hash32(this.s1 ^ hash32(label ^ Math.imul(2, 0x9e3779b9))) | 0;
    child.s2 = hash32(this.s2 ^ hash32(label ^ Math.imul(3, 0x9e3779b9))) | 0;
    child.s3 = hash32(this.s3 ^ hash32(label ^ Math.imul(4, 0x9e3779b9))) | 0;
    if ((child.s0 | child.s1 | child.s2 | child.s3) === 0) child.s0 = 1;
    return child;
  }

  /** The four state words, for saving. */
  getState(): Int32Array {
    return Int32Array.of(this.s0, this.s1, this.s2, this.s3);
  }

  /** A generator that continues exactly from a saved state. */
  static restore(state: ArrayLike<number>): Rng {
    const g = new Rng(0);
    g.s0 = state[0] | 0;
    g.s1 = state[1] | 0;
    g.s2 = state[2] | 0;
    g.s3 = state[3] | 0;
    return g;
  }
}
