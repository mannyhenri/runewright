// Step 2: the world grid and its seeded generator.
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import * as fields from '../packages/fields/src/index';
import {
  BIOMES, CELL_COUNT, CHANNELS, CHANNEL_COUNT, CHUNK_CELLS, CHUNK_COUNT, DIRECTION, DIRECTION_MAX, EARTH,
  FIRE, FieldError, GENERATED_MAX, HEAT, MANA, MOTION, NEIGHBOR_DX, NEIGHBOR_DY, PARAMS, PRESSURE, WATER,
  WIND, WORLD_SIZE, World, biomeAt, cellId, cellOfChunkLocal, cellValues, cellX, cellY, chunkOf,
  generateChunk, generateWorld, localOf, neighbor, partitionChunks, worldSpec,
} from '../packages/fields/src/index';
import { seedFromText } from '../packages/fixed/src/index';
import { Rand, exportedConstants, exportedOperations } from './lib/fixed-ops';
import { channelDigests, shuffled, worldDigest } from './lib/fields-digest';

const ROOT = join(import.meta.dirname, '..');
const OPERATIONS = 10_000_000;

/** Every operation the package exports, and the test below that covers it. */
const COVERED: Record<string, string> = {
  'World.get': 'reference grid',
  'World.set': 'reference grid',
  'World.sample': 'reference grid',
  'World.chunk': 'reference grid',
  'World.slotOf': 'storage arrangement',
  cellId: 'cell numbering',
  cellX: 'cell numbering',
  cellY: 'cell numbering',
  chunkOf: 'cell numbering',
  localOf: 'cell numbering',
  cellOfChunkLocal: 'cell numbering',
  neighbor: 'reference grid',
  partitionChunks: 'update order',
  worldSpec: 'generator knobs',
  cellValues: 'any chunk order',
  biomeAt: 'biomes',
  generateChunk: 'any chunk order',
  generateWorld: 'any chunk order',
};

const CONSTANTS: Record<string, unknown> = {
  PACKAGE: '@runewright/fields',
  WORLD_SIZE: 1024,
  CHUNK_SIZE: 64,
  CHUNKS_PER_SIDE: 16,
  CHUNK_COUNT: 256,
  CHUNK_CELLS: 4096,
  CELL_COUNT: 1048576,
  CHANNEL_COUNT: 9,
  FIRE: 0,
  WATER: 1,
  WIND: 2,
  EARTH: 3,
  HEAT: 4,
  PRESSURE: 5,
  MOTION: 6,
  DIRECTION: 7,
  MANA: 8,
  DIRECTION_MAX: 65535,
  GENERATED_MAX: 1048576,
};
const TABLES = ['BIOMES', 'CHANNELS', 'NEIGHBOR_DX', 'NEIGHBOR_DY', 'PARAMS'];

const EXPECTED_CHANNELS = ['fire', 'water', 'wind', 'earth', 'heat', 'pressure', 'motion', 'direction', 'mana'];

function throwsField(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    if (e instanceof FieldError) return e.code;
    throw e;
  }
  return '';
}

test('the package exports exactly the covered operations and the stated constants', () => {
  expect(exportedOperations(fields)).toEqual(Object.keys(COVERED).sort());
  expect(exportedConstants(fields)).toEqual([...Object.keys(CONSTANTS), ...TABLES].sort());
  for (const [name, value] of Object.entries(CONSTANTS)) {
    expect((fields as Record<string, unknown>)[name], name).toBe(value);
  }
  expect([...CHANNELS]).toEqual(EXPECTED_CHANNELS);
  expect(CHANNELS.length).toBe(CHANNEL_COUNT);
  expect([FIRE, WATER, WIND, EARTH, HEAT, PRESSURE, MOTION, DIRECTION, MANA]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect([...NEIGHBOR_DX]).toEqual([1, 1, 0, -1, -1, -1, 0, 1]);
  expect([...NEIGHBOR_DY]).toEqual([0, 1, 1, 1, 0, -1, -1, -1]);
});

test('cell numbering: every cell has one chunk and one place in it', () => {
  const seen = new Uint8Array(CELL_COUNT);
  for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
    for (let local = 0; local < CHUNK_CELLS; local++) {
      const cell = cellOfChunkLocal(chunk, local);
      seen[cell]++;
      if (chunkOf(cell) !== chunk || localOf(cell) !== local) throw new Error(`cell ${cell} maps back wrongly`);
      const x = cellX(cell);
      const y = cellY(cell);
      if (cellId(x, y) !== cell || cell !== y * 1024 + x) throw new Error(`cell ${cell} has wrong coordinates`);
      if (chunk !== (y >> 6) * 16 + (x >> 6) || local !== (y & 63) * 64 + (x & 63)) {
        throw new Error(`cell ${cell} is in the wrong chunk`);
      }
    }
  }
  expect(seen.every((n) => n === 1)).toBe(true);
  expect(throwsField(() => cellId(1024, 0))).toBe('out-of-world');
  expect(throwsField(() => cellId(0, -1))).toBe('out-of-world');
  expect(throwsField(() => cellOfChunkLocal(256, 0))).toBe('out-of-world');
});

test(`${OPERATIONS.toLocaleString('en-US')} random reads and writes match a simple reference grid`, () => {
  test.setTimeout(600_000);
  const r = new Rand(0xf1e1d5);
  const world = new World(shuffled(CHUNK_COUNT, 77));
  // The reference: nine plain grids, indexed [channel][y][x]. No chunks, no tricks.
  const ref: number[][][] = CHANNELS.map(() => Array.from({ length: 1024 }, () => new Array<number>(1024).fill(0)));
  const tally = { writes: 0, rejected: 0, reads: 0, neighbors: 0, samples: 0 };
  const at = (ch: number, x: number, y: number): number => ref[ch][Math.min(1023, Math.max(0, y))][Math.min(1023, Math.max(0, x))];
  const mix = (a: number, b: number, t: number): number => a + Math.floor(((b - a) * t) / 65536);
  const fail = (k: number, what: string): never => {
    throw new Error(`operation ${k}: ${what}`);
  };

  for (let k = 0; k < OPERATIONS; k++) {
    const ch = r.below(9);
    const x = r.below(1024);
    const y = r.below(1024);
    const kind = r.below(16);
    if (kind < 7) {
      const v = ch === DIRECTION ? r.below(65536) : (r.u32() & 0x7fffffff) >>> r.below(31);
      world.set(ch, x, y, v);
      ref[ch][y][x] = v;
      tally.writes++;
    } else if (kind === 7) {
      let code = '';
      switch (r.below(7)) {
        case 0: code = throwsField(() => world.set(ch, x, y, -1 - r.below(1000))); break;
        case 1: code = throwsField(() => world.set(DIRECTION, x, y, 65536 + r.below(1000))); break;
        case 2: code = throwsField(() => world.set(ch, r.below(2) ? -1 - r.below(5) : 1024 + r.below(5), y, 1)); break;
        case 3: code = throwsField(() => world.set(ch, x, r.below(2) ? -1 - r.below(5) : 1024 + r.below(5), 1)); break;
        case 4: code = throwsField(() => world.set(ch, x, y, r.below(1000) + 0.5)); break;
        case 5: code = throwsField(() => world.set(9 + r.below(3), x, y, 1)); break;
        default: code = throwsField(() => world.set(ch, x, y, 2147483648 + r.below(1000))); break;
      }
      if (code === '') fail(k, 'an invalid write was accepted');
      if (world.get(ch, x, y) !== ref[ch][y][x]) fail(k, 'a rejected write changed the world');
      tally.rejected++;
    } else if (kind < 14) {
      if (world.get(ch, x, y) !== ref[ch][y][x]) fail(k, `get(${CHANNELS[ch]}, ${x}, ${y}) is ${world.get(ch, x, y)}, reference ${ref[ch][y][x]}`);
      tally.reads++;
    } else if (kind === 14) {
      const dir = r.below(8);
      const nx = x + NEIGHBOR_DX[dir];
      const ny = y + NEIGHBOR_DY[dir];
      const inside = nx >= 0 && nx < 1024 && ny >= 0 && ny < 1024;
      const n = neighbor(cellId(x, y), dir);
      if (n !== (inside ? ny * 1024 + nx : -1)) fail(k, `neighbor(${x},${y},${dir}) is ${n}`);
      if (inside && world.get(ch, cellX(n), cellY(n)) !== ref[ch][ny][nx]) fail(k, 'neighbour value differs');
      tally.neighbors++;
    } else {
      // Sampling positions run slightly past every edge, where the edge value must hold.
      const fx = r.below(1026 * 65536) - 65536;
      const fy = r.below(1026 * 65536) - 65536;
      if (ch === DIRECTION) {
        if (throwsField(() => world.sample(ch, fx, fy)) === '') fail(k, 'direction was sampled as if it were an amount');
      } else {
        const cx = Math.min(1023 * 65536, Math.max(0, fx));
        const cy = Math.min(1023 * 65536, Math.max(0, fy));
        const x0 = Math.floor(cx / 65536);
        const y0 = Math.floor(cy / 65536);
        const tx = cx - x0 * 65536;
        const ty = cy - y0 * 65536;
        const top = mix(at(ch, x0, y0), at(ch, x0 + 1, y0), tx);
        const bottom = mix(at(ch, x0, y0 + 1), at(ch, x0 + 1, y0 + 1), tx);
        const want = mix(top, bottom, ty);
        const got = world.sample(ch, fx, fy);
        if (got !== want) fail(k, `sample(${CHANNELS[ch]}, ${fx}, ${fy}) is ${got}, reference ${want}`);
      }
      tally.samples++;
    }
  }

  // Afterwards the whole world must equal the reference, by coordinates and by chunk.
  for (let ch = 0; ch < 9; ch++) {
    for (let y = 0; y < 1024; y++) {
      const row = ref[ch][y];
      for (let x = 0; x < 1024; x++) if (world.get(ch, x, y) !== row[x]) fail(OPERATIONS, `final ${CHANNELS[ch]} at ${x},${y}`);
    }
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const cells = world.chunk(ch, chunk);
      expect(cells.length).toBe(CHUNK_CELLS);
      for (let local = 0; local < CHUNK_CELLS; local++) {
        const cell = cellOfChunkLocal(chunk, local);
        if (cells[local] !== ref[ch][cellY(cell)][cellX(cell)]) fail(OPERATIONS, `final chunk ${chunk} cell ${local}`);
      }
    }
  }
  expect(Object.values(tally).reduce((a, b) => a + b, 0)).toBe(OPERATIONS);
  console.log(`MEASURED reference grid: ${JSON.stringify(tally)}`);
});

test('reads outside the world and bad arguments are refused', () => {
  const world = new World();
  for (const [x, y] of [[-1, 0], [0, -1], [1024, 0], [0, 1024], [0.5, 0], [0, Number.NaN]]) {
    expect(throwsField(() => world.get(HEAT, x, y)), `${x},${y}`).toBe('out-of-world');
  }
  expect(throwsField(() => world.get(9, 0, 0))).toBe('bad-argument');
  expect(throwsField(() => world.get(-1, 0, 0))).toBe('bad-argument');
  expect(throwsField(() => world.chunk(HEAT, 256))).toBe('out-of-world');
  expect(throwsField(() => neighbor(0, 8))).toBe('bad-argument');
  expect(throwsField(() => neighbor(CELL_COUNT, 0))).toBe('out-of-world');
  expect(throwsField(() => new World([0, 1, 2]))).toBe('bad-argument');
  expect(throwsField(() => new World(new Array(256).fill(0)))).toBe('bad-argument');
  expect(world.get(MANA, 1023, 1023)).toBe(0);
});

test('sampling between cells is smooth and exact at cell centres', () => {
  const world = new World();
  world.set(HEAT, 10, 10, 1000);
  world.set(HEAT, 11, 10, 2000);
  world.set(HEAT, 10, 11, 3000);
  world.set(HEAT, 11, 11, 5000);
  const at = (x16: number, y16: number): number => world.sample(HEAT, x16, y16);
  expect(at(10 << 16, 10 << 16)).toBe(1000);
  expect(at(11 << 16, 10 << 16)).toBe(2000);
  expect(at((10 << 16) + 32768, 10 << 16)).toBe(1500);
  expect(at(10 << 16, (10 << 16) + 32768)).toBe(2000);
  expect(at((10 << 16) + 32768, (10 << 16) + 32768)).toBe(2750);
  let last = 1000;
  for (let t = 0; t <= 65536; t += 257) {
    const v = at((10 << 16) + t, 10 << 16);
    expect(v).toBeGreaterThanOrEqual(last);
    expect(v).toBeLessThanOrEqual(2000);
    last = v;
  }
});

test('storage arrangement: where a chunk is kept never changes what it holds', () => {
  const slots = shuffled(CHUNK_COUNT, 5);
  const world = new World(slots);
  const plain = new World();
  for (let id = 0; id < CHUNK_COUNT; id++) {
    expect(world.slotOf(id)).toBe(slots[id]);
    expect(plain.slotOf(id)).toBe(id);
  }
  const r = new Rand(9);
  for (let k = 0; k < 100_000; k++) {
    const ch = r.below(9);
    const x = r.below(1024);
    const y = r.below(1024);
    const v = r.below(65536);
    world.set(ch, x, y, v);
    plain.set(ch, x, y, v);
  }
  expect(channelDigests(world)).toEqual(channelDigests(plain));
});

test('update order: splitting the chunks among workers never changes the order of cells', () => {
  const canonical: number[] = [];
  for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) canonical.push(chunk);
  for (let workers = 1; workers <= CHUNK_COUNT; workers++) {
    const parts = partitionChunks(workers);
    expect(parts.length).toBe(workers);
    const order: number[] = [];
    let smallest = CHUNK_COUNT;
    let largest = 0;
    for (const { start, end } of parts) {
      for (let chunk = start; chunk < end; chunk++) order.push(chunk);
      smallest = Math.min(smallest, end - start);
      largest = Math.max(largest, end - start);
    }
    if (order.join() !== canonical.join()) throw new Error(`${workers} workers visit chunks in a different order`);
    expect(largest - smallest).toBeLessThanOrEqual(1);
    expect(smallest).toBeGreaterThanOrEqual(1);
  }
  expect(throwsField(() => partitionChunks(0))).toBe('bad-argument');
  expect(throwsField(() => partitionChunks(257))).toBe('bad-argument');

  // The same walk over two worlds stored differently reads the same cells in the same order.
  const spec = worldSpec('order', {});
  const a = new World();
  const b = new World(shuffled(CHUNK_COUNT, 31));
  for (const id of [0, 17, 255]) {
    generateChunk(a, spec, id);
    generateChunk(b, spec, id);
  }
  for (const workers of [1, 2, 4, 8, 48]) {
    let ha = 0;
    let hb = 0;
    for (const { start, end } of partitionChunks(workers)) {
      for (let chunk = start; chunk < end; chunk++) {
        const ca = a.chunk(EARTH, chunk);
        const cb = b.chunk(EARTH, chunk);
        for (let i = 0; i < CHUNK_CELLS; i++) {
          ha = Math.imul(ha ^ ca[i], 0x01000193);
          hb = Math.imul(hb ^ cb[i], 0x01000193);
        }
      }
    }
    expect(ha).toBe(hb);
  }
});

test('the same seed generates an identical world in any chunk order', () => {
  test.setTimeout(600_000);
  const spec = worldSpec('Runewright', {});
  const a = new World();
  const started = performance.now();
  generateWorld(a, spec);
  const seconds = (performance.now() - started) / 1000;
  const want = channelDigests(a);

  // Reverse order into shuffled storage.
  const b = new World(shuffled(CHUNK_COUNT, 1));
  generateWorld(b, spec, Array.from({ length: CHUNK_COUNT }, (_, i) => CHUNK_COUNT - 1 - i));
  expect(channelDigests(b)).toEqual(want);

  // Random order, different storage, some chunks generated twice.
  const c = new World(shuffled(CHUNK_COUNT, 2));
  for (const id of shuffled(CHUNK_COUNT, 3)) generateChunk(c, spec, id);
  for (const id of [200, 3, 3, 77]) generateChunk(c, spec, id);
  expect(channelDigests(c)).toEqual(want);

  // Cell by cell, not just by digest.
  for (let ch = 0; ch < 9; ch++) {
    for (let id = 0; id < CHUNK_COUNT; id++) {
      const x = a.chunk(ch, id);
      const y = b.chunk(ch, id);
      const z = c.chunk(ch, id);
      for (let i = 0; i < CHUNK_CELLS; i++) if (x[i] !== y[i] || x[i] !== z[i]) throw new Error(`chunk ${id} differs`);
    }
  }

  // Any single cell can be computed alone and gives the same nine values.
  const r = new Rand(4);
  const out = new Int32Array(9);
  for (let k = 0; k < 20_000; k++) {
    const x = r.below(1024);
    const y = r.below(1024);
    cellValues(spec, x, y, out);
    for (let ch = 0; ch < 9; ch++) if (out[ch] !== a.get(ch, x, y)) throw new Error(`cell ${x},${y} differs alone`);
  }

  expect(worldDigest('Runewright', {}, 0)).toEqual(want);
  expect(worldDigest(seedFromText('Runewright'), {}, 9)).toEqual(want);
  expect(worldDigest('Runewright2', {}, 0)).not.toEqual(want);
  console.log(`MEASURED generating one world of ${CELL_COUNT.toLocaleString('en-US')} cells took ${seconds.toFixed(2)} s`);
});

test('a generated world is in range, smooth and varied', () => {
  test.setTimeout(600_000);
  const spec = worldSpec(20261210, {});
  const world = new World();
  generateWorld(world, spec);
  const totals = new Array<number>(9).fill(0);
  for (let ch = 0; ch < 9; ch++) {
    const top = ch === DIRECTION ? DIRECTION_MAX : GENERATED_MAX;
    for (let id = 0; id < CHUNK_COUNT; id++) {
      const cells = world.chunk(ch, id);
      for (let i = 0; i < CHUNK_CELLS; i++) {
        if (cells[i] < 0 || cells[i] > top) throw new Error(`${CHANNELS[ch]} value ${cells[i]} is out of range`);
        totals[ch] += cells[i];
      }
    }
  }
  // A direction only exists where something is moving.
  let still = 0;
  for (let id = 0; id < CHUNK_COUNT; id++) {
    const amount = world.chunk(MOTION, id);
    const dir = world.chunk(DIRECTION, id);
    for (let i = 0; i < CHUNK_CELLS; i++) {
      if (amount[i] === 0) {
        still++;
        if (dir[i] !== 0) throw new Error('a still cell has a direction');
      }
    }
  }
  // Smooth: the ground and the air pressure never jump between neighbouring cells.
  let steepest = 0;
  for (const ch of [EARTH, PRESSURE]) {
    for (let y = 0; y < 1024; y++) {
      for (let x = 0; x < 1023; x++) {
        steepest = Math.max(steepest, Math.abs(world.get(ch, x + 1, y) - world.get(ch, x, y)), Math.abs(world.get(ch, y, x + 1) - world.get(ch, y, x)));
      }
    }
  }
  expect(steepest).toBeLessThan(32768);
  // Varied: every element and every form is present somewhere, but water and fire are not everywhere.
  for (const ch of [WATER, WIND, EARTH, HEAT, PRESSURE, MOTION, MANA]) expect(totals[ch], CHANNELS[ch]).toBeGreaterThan(0);
  const counts = new Array<number>(BIOMES.length).fill(0);
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) counts[biomeAt(spec, x, y)]++;
  const present = counts.filter((n) => n > 0).length;
  expect(present).toBeGreaterThanOrEqual(7);
  const share = Object.fromEntries(BIOMES.map((b, i) => [b, `${((counts[i] * 100) / 262144).toFixed(1)}%`]));
  console.log(`MEASURED default world biomes: ${JSON.stringify(share)}`);
  console.log(`MEASURED steepest step between neighbouring cells (earth, pressure): ${steepest} of 65536; still cells: ${still}`);
});

test('biomes: every cell has exactly one, from the stated list', () => {
  expect([...BIOMES]).toEqual(['ocean', 'coast', 'river', 'wetland', 'grassland', 'forest', 'desert', 'mountain', 'snow', 'volcanic']);
  const spec = worldSpec(3, {});
  const again = worldSpec(3, {});
  const r = new Rand(8);
  for (let k = 0; k < 50_000; k++) {
    const x = r.below(1024);
    const y = r.below(1024);
    const b = biomeAt(spec, x, y);
    if (!Number.isInteger(b) || b < 0 || b >= BIOMES.length) throw new Error(`biome ${b} at ${x},${y}`);
    if (biomeAt(again, x, y) !== b) throw new Error('biome is not repeatable');
  }
  expect(throwsField(() => biomeAt(spec, 1024, 0))).toBe('out-of-world');
});

/** Sums and biome counts over a lattice of 16,384 cells, enough to see what a knob does. */
function survey(params: Record<string, number>, seed = 11): { total: number[]; biome: Record<string, number>; maxEarth: number; minEarth: number } {
  const spec = worldSpec(seed, params);
  const out = new Int32Array(9);
  const total = new Array<number>(9).fill(0);
  const biome: Record<string, number> = Object.fromEntries(BIOMES.map((b) => [b, 0]));
  let maxEarth = 0;
  let minEarth = Infinity;
  for (let y = 4; y < 1024; y += 8) {
    for (let x = 4; x < 1024; x += 8) {
      cellValues(spec, x, y, out);
      for (let ch = 0; ch < 9; ch++) total[ch] += out[ch];
      maxEarth = Math.max(maxEarth, out[EARTH]);
      minEarth = Math.min(minEarth, out[EARTH]);
      biome[BIOMES[biomeAt(spec, x, y)]]++;
    }
  }
  return { total, biome, maxEarth, minEarth };
}

const SURVEYED = 128 * 128;

/** What each generator knob must visibly do, from its lowest setting to its highest. */
const KNOB_EFFECTS: Record<string, (low: ReturnType<typeof survey>, mid: ReturnType<typeof survey>, high: ReturnType<typeof survey>) => void> = {
  seaLevel: (low, mid, high) => {
    expect(low.biome.ocean).toBe(0);
    expect(high.biome.ocean).toBe(SURVEYED);
    expect(mid.biome.ocean).toBeGreaterThan(0);
    expect(mid.biome.ocean).toBeLessThan(SURVEYED);
  },
  mountains: (low, mid, high) => {
    expect(high.maxEarth - high.minEarth).toBeGreaterThan(mid.maxEarth - mid.minEarth);
    expect(mid.maxEarth - mid.minEarth).toBeGreaterThan(low.maxEarth - low.minEarth);
    expect(high.biome.mountain).toBeGreaterThan(low.biome.mountain);
  },
  rivers: (low, mid, high) => {
    expect(low.biome.river).toBe(0);
    expect(mid.biome.river).toBeGreaterThan(0);
    expect(high.biome.river).toBeGreaterThan(mid.biome.river);
  },
  temperature: (low, mid, high) => {
    expect(mid.total[HEAT]).toBeGreaterThan(low.total[HEAT]);
    expect(high.total[HEAT]).toBeGreaterThan(mid.total[HEAT]);
    expect(low.biome.snow).toBeGreaterThan(high.biome.snow);
  },
  moisture: (low, mid, high) => {
    expect(mid.total[WATER]).toBeGreaterThan(low.total[WATER]);
    expect(high.total[WATER]).toBeGreaterThan(mid.total[WATER]);
    expect(low.biome.desert).toBeGreaterThan(high.biome.desert);
  },
  mana: (low, mid, high) => {
    expect(low.total[MANA]).toBe(0);
    expect(mid.total[MANA]).toBeGreaterThan(0);
    expect(high.total[MANA]).toBeGreaterThan(mid.total[MANA]);
  },
  wind: (low, mid, high) => {
    expect(low.total[MOTION]).toBe(0);
    expect(low.total[DIRECTION]).toBe(0);
    expect(mid.total[MOTION]).toBeGreaterThan(0);
    expect(high.total[MOTION]).toBeGreaterThan(mid.total[MOTION]);
  },
  volcanism: (low, mid, high) => {
    expect(low.total[FIRE]).toBe(0);
    expect(low.biome.volcanic).toBe(0);
    expect(high.total[FIRE]).toBeGreaterThan(mid.total[FIRE]);
    expect(high.biome.volcanic).toBeGreaterThan(0);
  },
};

test('generator knobs: the knob list and the list of tested effects are the same', () => {
  expect(Object.keys(KNOB_EFFECTS).sort()).toEqual(Object.keys(PARAMS).sort());
  for (const [name, knob] of Object.entries(PARAMS)) {
    expect(Number.isInteger(knob.min) && Number.isInteger(knob.max) && Number.isInteger(knob.default), name).toBe(true);
    expect(knob.min <= knob.default && knob.default <= knob.max, name).toBe(true);
    expect(throwsField(() => worldSpec(1, { [name]: knob.max + 1 })), name).toBe('out-of-range');
    expect(throwsField(() => worldSpec(1, { [name]: knob.min - 1 })), name).toBe('out-of-range');
    expect(throwsField(() => worldSpec(1, { [name]: knob.min + 0.5 })), name).toBe('out-of-range');
  }
  expect(throwsField(() => worldSpec(1, { dragons: 3 }))).toBe('bad-argument');
  expect(throwsField(() => worldSpec(1.5, {}))).toBe('bad-argument');
  const spec = worldSpec('abc', { seaLevel: 10 });
  expect(spec.seed).toBe(seedFromText('abc'));
  expect(spec.params.seaLevel).toBe(10);
  expect(Object.keys(spec.params).sort()).toEqual(Object.keys(PARAMS).sort());
  expect(Object.isFrozen(spec) && Object.isFrozen(spec.params)).toBe(true);
});

for (const name of Object.keys(KNOB_EFFECTS)) {
  test(`generator knob ${name} changes the world the way it says, and every setting stays in range`, () => {
    test.setTimeout(300_000);
    const knob = PARAMS[name];
    const low = survey({ [name]: knob.min });
    const mid = survey({ [name]: knob.default });
    const high = survey({ [name]: knob.max });
    KNOB_EFFECTS[name](low, mid, high);
  });
}

test('extreme knob settings together still give only valid values', () => {
  test.setTimeout(300_000);
  const r = new Rand(2026);
  const out = new Int32Array(9);
  const names = Object.keys(PARAMS);
  for (let world = 0; world < 200; world++) {
    const params: Record<string, number> = {};
    for (const n of names) params[n] = [PARAMS[n].min, PARAMS[n].max, PARAMS[n].min + r.below(PARAMS[n].max - PARAMS[n].min + 1)][r.below(3)];
    const spec = worldSpec(r.u32(), params);
    for (let k = 0; k < 2000; k++) {
      const x = r.below(1024);
      const y = r.below(1024);
      cellValues(spec, x, y, out);
      for (let ch = 0; ch < 9; ch++) {
        const top = ch === DIRECTION ? DIRECTION_MAX : GENERATED_MAX;
        if (!(out[ch] >= 0 && out[ch] <= top)) throw new Error(`${CHANNELS[ch]} = ${out[ch]} with ${JSON.stringify(params)} seed ${spec.seed} at ${x},${y}`);
      }
      if (out[MOTION] === 0 && out[DIRECTION] !== 0) throw new Error('a still cell has a direction');
    }
  }
});

// The passes that are timed. Each is the shape a field step will have: take a chunk's values as
// plain integer arrays and walk its 4,096 cells in order.
function sumOne(cells: Int32Array, acc: number): number {
  for (let i = 0; i < cells.length; i++) acc = (acc + cells[i]) | 0;
  return acc;
}

function sumFour(a: Int32Array, b: Int32Array, c: Int32Array, d: Int32Array, acc: number): number {
  for (let i = 0; i < a.length; i++) acc = (acc + a[i] + b[i] + c[i] + d[i]) | 0;
  return acc;
}

function sumNine(v: Int32Array[], acc: number): number {
  const a = v[0], b = v[1], c = v[2], d = v[3], e = v[4], f = v[5], g = v[6], h = v[7], k = v[8];
  for (let i = 0; i < a.length; i++) acc = (acc + a[i] + b[i] + c[i] + d[i] + e[i] + f[i] + g[i] + h[i] + k[i]) | 0;
  return acc;
}

function bestOf(runs: number, pass: () => number): { ms: number; sum: number } {
  let ms = Infinity;
  let sum = 0;
  for (let k = 0; k < runs; k++) {
    const t = performance.now();
    sum = pass();
    ms = Math.min(ms, performance.now() - t);
  }
  return { ms, sum };
}

test('iterating the whole world takes under 4 ms', () => {
  test.setTimeout(300_000);
  const world = new World(shuffled(CHUNK_COUNT, 12));
  generateWorld(world, worldSpec('timing', {}));
  // Every cell, in the fixed order, reading one field.
  const passOne = (): number => {
    let acc = 0;
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) acc = sumOne(world.chunk(HEAT, chunk), acc);
    return acc;
  };
  // Every cell, reading its four elements together.
  const passFour = (): number => {
    let acc = 0;
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      acc = sumFour(world.chunk(FIRE, chunk), world.chunk(WATER, chunk), world.chunk(WIND, chunk), world.chunk(EARTH, chunk), acc);
    }
    return acc;
  };
  // Every cell, reading all nine of its values together.
  const views: Int32Array[] = [];
  const passNine = (): number => {
    let acc = 0;
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      for (let ch = 0; ch < 9; ch++) views[ch] = world.chunk(ch, chunk);
      acc = sumNine(views, acc);
    }
    return acc;
  };
  const expected = (channels: number[]): number => {
    let acc = 0;
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      for (const ch of channels) {
        for (let local = 0; local < CHUNK_CELLS; local++) {
          const cell = cellOfChunkLocal(chunk, local);
          acc = (acc + world.get(ch, cellX(cell), cellY(cell))) | 0;
        }
      }
    }
    return acc;
  };
  const one = bestOf(300, passOne);
  const four = bestOf(300, passFour);
  const nine = bestOf(300, passNine);
  // Each timed pass really visited every cell: its sum equals a slow walk by coordinates.
  expect(one.sum).toBe(expected([HEAT]));
  expect(four.sum).toBe(expected([FIRE, WATER, WIND, EARTH]));
  expect(nine.sum).toBe(expected([FIRE, WATER, WIND, EARTH, HEAT, PRESSURE, MOTION, DIRECTION, MANA]));
  console.log(
    `MEASURED whole-world pass over ${CELL_COUNT.toLocaleString('en-US')} cells, best of 300: ` +
      `one field ${one.ms.toFixed(2)} ms, the four elements ${four.ms.toFixed(2)} ms, all nine values ${nine.ms.toFixed(2)} ms`,
  );
  expect(one.ms).toBeLessThan(4);
  expect(four.ms).toBeLessThan(4);
  // Reading all nine values of every cell is 9.4 million reads. It is held to one 60 fps frame.
  expect(nine.ms).toBeLessThan(16);
});

test('Node and the test browser generate the identical world', async ({ page }) => {
  test.setTimeout(600_000);
  const params = { seaLevel: 35, volcanism: 60, rivers: 80 };
  const node = [worldDigest('Runewright', {}, 0), worldDigest(424242, params, 7)];
  await page.goto('/');
  const browser = await page.evaluate(
    async ([path, p]) => {
      const lib = await import(/* @vite-ignore */ path as string);
      return [lib.worldDigest('Runewright', {}, 3), lib.worldDigest(424242, p, 0)];
    },
    [`/@fs${join(ROOT, 'tests/lib/fields-digest.ts')}`, params] as const,
  );
  expect(browser).toEqual(node);
  console.log(`MEASURED Node and browser agree on 2 worlds, 9 channels each: ${JSON.stringify(node[0])}`);
});
