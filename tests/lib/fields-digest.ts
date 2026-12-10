// Shared by Node and the test browser: generate a world and fold every value into one hash per
// channel, reading cells in the canonical order. Test code, so ordinary numbers are fine.
import * as fields from '../../packages/fields/src/index';
import { Rand } from './fixed-ops';

/** A random arrangement of the numbers 0..n-1. */
export function shuffled(n: number, seed: number): number[] {
  const r = new Rand(seed);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = r.below(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function channelDigests(world: fields.World): Record<string, string> {
  const out: Record<string, string> = {};
  fields.CHANNELS.forEach((name, ch) => {
    let h = 0x811c9dc5;
    for (let id = 0; id < fields.CHUNK_COUNT; id++) {
      const cells = world.chunk(ch, id);
      for (let i = 0; i < cells.length; i++) h = Math.imul(h ^ cells[i], 0x01000193);
    }
    out[name] = (h >>> 0).toString(16).padStart(8, '0');
  });
  return out;
}

/** Generates a world with its chunks stored and built in an order chosen by arrangement. */
export function worldDigest(
  seed: number | string,
  params: Record<string, number>,
  arrangement: number,
): Record<string, string> {
  const spec = fields.worldSpec(seed, params);
  const world = new fields.World(arrangement === 0 ? undefined : shuffled(fields.CHUNK_COUNT, arrangement));
  const order = arrangement === 0 ? undefined : shuffled(fields.CHUNK_COUNT, arrangement ^ 0x5bd1e995);
  fields.generateWorld(world, spec, order);
  return channelDigests(world);
}
