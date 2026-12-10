// The seeded world generator. Every value of every cell is a function of the seed, the knobs
// and the cell's own position, and of nothing else: no cell is computed from another cell, so
// the world comes out the same in any chunk order and on any number of workers.
//
// Shapes come from value noise: random heights on a coarse lattice (hashCoords of the seed and
// the lattice point), blended smoothly in between, summed over several lattice sizes. All of it
// is whole-number arithmetic on values from 0 to 65535. Where a product is shifted down, the
// dropped bits are part of a shape being drawn, not energy; no ledger exists yet at generation.
import { type Rem, atan2, divInt, hash32, hashCoords, hypot, seedFromText } from '../../fixed/src/index';
import { FieldError } from './errors';
import {
  CHANNEL_COUNT, CHUNK_CELLS, CHUNK_COUNT, DIRECTION, EARTH, FIRE, HEAT, MANA, MOTION, PRESSURE, WATER,
  WIND, WORLD_SIZE,
} from './layout';
import { type World } from './world';

/** The largest amount the generator puts in any cell: 16 units of 65536. */
export const GENERATED_MAX = 1048576;

export interface Knob {
  readonly min: number;
  readonly max: number;
  readonly default: number;
  readonly does: string;
}

function knob(def: number, does: string): Knob {
  return Object.freeze({ min: 0, max: 100, default: def, does });
}

/** The generator's knobs. Each is a whole number from min to max. */
export const PARAMS: Readonly<Record<string, Knob>> = Object.freeze({
  seaLevel: knob(45, 'How high the sea stands. 0 is a world with no ocean, 100 is all ocean.'),
  mountains: knob(50, 'How far the ground rises and falls. 0 is flat.'),
  rivers: knob(50, 'How wide and how many the rivers are. 0 is none.'),
  temperature: knob(50, 'How much heat the world holds. 0 is frozen.'),
  moisture: knob(50, 'How much water the land holds. 0 is dry land.'),
  mana: knob(50, 'How much mana lies in the ground, its ley lines and its springs. 0 is none.'),
  wind: knob(50, 'How hard the air moves. 0 is still air.'),
  volcanism: knob(25, 'How many hot spots break the surface, and how large. 0 is none.'),
});

export const BIOMES = Object.freeze([
  'ocean', 'coast', 'river', 'wetland', 'grassland', 'forest', 'desert', 'mountain', 'snow', 'volcanic',
] as const);

/** A seed and a full set of knob settings: everything that decides a world. */
export interface WorldSpec {
  readonly seed: number;
  readonly params: Readonly<Record<string, number>>;
  /** Each knob as a fraction of its full travel, 0 to 65536. */
  readonly scale: Readonly<Record<string, number>>;
  /** One independent seed per layer of the world, all derived from the seed. */
  readonly layers: Readonly<Record<string, number>>;
}

const LAYERS = ['ground', 'moisture', 'warmth', 'river', 'hotspot', 'air', 'mana', 'ley', 'spring'];

/**
 * Checks a seed and knob settings and fills in defaults. The seed is a whole number or a
 * phrase; a phrase is turned into a number by seedFromText.
 */
export function worldSpec(seed: number | string, params: Readonly<Record<string, number>>): WorldSpec {
  let s: number;
  if (typeof seed === 'string') s = seedFromText(seed);
  else if (Number.isInteger(seed) && seed >= -2147483648 && seed <= 4294967295) s = seed >>> 0;
  else throw new FieldError('bad-argument', 'worldSpec');
  for (const name of Object.keys(params)) {
    if (!Object.hasOwn(PARAMS, name)) throw new FieldError('bad-argument', `worldSpec: unknown knob ${name}`);
  }
  const full: Record<string, number> = {};
  const scale: Record<string, number> = {};
  const out: Rem = { rem: 0 };
  for (const [name, k] of Object.entries(PARAMS)) {
    const v = Object.hasOwn(params, name) ? params[name] : k.default;
    if (!Number.isInteger(v) || v < k.min || v > k.max) throw new FieldError('out-of-range', `worldSpec: ${name}`);
    full[name] = v;
    scale[name] = divInt((v - k.min) << 16, k.max - k.min, out);
  }
  const layers: Record<string, number> = {};
  LAYERS.forEach((name, i) => {
    layers[name] = hash32(s ^ Math.imul(i + 1, 0x9e3779b9));
  });
  return Object.freeze({ seed: s, params: Object.freeze(full), scale: Object.freeze(scale), layers: Object.freeze(layers) });
}

/** a * s / 65536 rounded down, for 0 <= a <= 65535 and 0 <= s <= 65536. */
function frac(a: number, s: number): number {
  return Math.imul(a, s) >>> 16;
}

/** a scaled by a knob so that the knob's middle leaves it unchanged; capped at 65535. */
function gain(a: number, s: number): number {
  return Math.min(65535, Math.imul(a, s) >>> 15);
}

/** One layer of value noise at (x, y) with lattice spacing 2^k cells. Returns 0 to 65535. */
function noise(seed: number, x: number, y: number, k: number): number {
  const ix = x >> k;
  const iy = y >> k;
  const mask = (1 << k) - 1;
  // Smooth the position between lattice points: 3t^2 - 2t^3.
  let t = (x & mask) << (16 - k);
  let t2 = Math.imul(t, t) >>> 16;
  const sx = Math.min(65536, t2 + t2 + t2 - frac(t2, t) - frac(t2, t));
  t = (y & mask) << (16 - k);
  t2 = Math.imul(t, t) >>> 16;
  const sy = Math.min(65536, t2 + t2 + t2 - frac(t2, t) - frac(t2, t));
  const a = hashCoords(seed, ix, iy) & 0xffff;
  const b = hashCoords(seed, ix + 1, iy) & 0xffff;
  const c = hashCoords(seed, ix, iy + 1) & 0xffff;
  const d = hashCoords(seed, ix + 1, iy + 1) & 0xffff;
  const top = (Math.imul(a, 65536 - sx) + Math.imul(b, sx)) >>> 16;
  const bottom = (Math.imul(c, 65536 - sx) + Math.imul(d, sx)) >>> 16;
  return (Math.imul(top, 65536 - sy) + Math.imul(bottom, sy)) >>> 16;
}

/**
 * Several layers of noise summed, each with half the spacing and half the weight of the one
 * before. Returns 0 to 65535, centred near 32768 * (1 - 1/2^octaves).
 */
function layered(seed: number, x: number, y: number, k: number, octaves: number): number {
  let sum = 0;
  for (let i = 0; i < octaves; i++) sum += noise((seed + Math.imul(i, 0x9e3779b9)) | 0, x, y, k - i) >> (i + 1);
  return sum;
}

// What the generator works out about a cell before turning it into amounts. Module-level so
// that no memory is allocated per cell; filled by survey() and read at once by its caller.
let elevation = 0; // 0..65535
let sea = 0; // the sea stands where elevation < sea
let wetness = 0; // 0..65535
let warmth = 0; // 0..65535
let riverDepth = 0; // > 0 in a river
let fire = 0; // > 0 on a hot spot above the sea
let ventHeat = 0; // extra heat of a hot spot, above or below the sea
let air = 0; // 0..65535, the smooth pressure field

const MOUNTAIN_LINE = 41000;
const SNOW_LINE = 9000;
const COAST_RISE = 700;
const WETLAND_RISE = 6000;
const WETLAND_WET = 36000;
const FOREST_WET = 30000;
const DESERT_WET = 25000;

function survey(spec: WorldSpec, x: number, y: number): void {
  const { scale, layers } = spec;
  // Ground: five layers from 256 cells down to 16, stretched about the middle by the mountains knob.
  const g = layered(layers.ground, x, y, 8, 5) - 31744;
  const rise = Math.imul(Math.abs(g), scale.mountains) >>> 15;
  elevation = Math.max(0, Math.min(65535, g < 0 ? 32768 - rise : 32768 + rise));
  sea = scale.seaLevel;
  const height = elevation > sea ? elevation - sea : 0;

  // Wetness: half its own pattern, half how low the land lies.
  wetness = gain((layered(layers.moisture, x, y, 7, 3) >> 1) + ((65535 - elevation) >> 1), scale.moisture);

  // Rivers run along the middle contour of their own slow pattern, on land only.
  riverDepth = 0;
  if (elevation >= sea) {
    const width = scale.rivers >> 6;
    const off = Math.abs(layered(layers.river, x, y, 7, 3) - 28672);
    if (off < width) riverDepth = width - off;
  }

  // Hot spots: the rare high peaks of a coarse pattern. Above the sea they burn; below it they
  // only heat the water.
  fire = 0;
  ventHeat = 0;
  const peak = noise(layers.hotspot, x, y, 5) - (65536 - (scale.volcanism >> 3));
  if (peak > 0) {
    ventHeat = peak << 5;
    if (elevation >= sea) fire = peak << 6;
  }

  // Warmth: warmest along the middle row, colder toward the top and bottom edges and with
  // height above the sea, with a little pattern of its own.
  const lat = Math.abs(y - 512);
  const sun = Math.max(0, 65535 - (lat << 7));
  const base = (sun >> 1) + (sun >> 2) + (layered(layers.warmth, x, y, 7, 2) >> 2);
  warmth = gain(Math.max(0, base - height), scale.temperature);

  air = layered(layers.air, x, y, 8, 3);
}

function checkCell(x: number, y: number, op: string): void {
  if (x >>> 0 !== x || x >= WORLD_SIZE || y >>> 0 !== y || y >= WORLD_SIZE) throw new FieldError('out-of-world', op);
}

/**
 * The nine values of the cell at (x, y) in the world a spec describes, written to out in
 * channel order. Needs nothing but the spec and the position.
 */
export function cellValues(spec: WorldSpec, x: number, y: number, out: Int32Array): void {
  checkCell(x, y, 'cellValues');
  if (out.length < CHANNEL_COUNT) throw new FieldError('bad-argument', 'cellValues');
  survey(spec, x, y);
  const { scale, layers } = spec;

  out[EARTH] = elevation << 4;
  out[FIRE] = Math.min(GENERATED_MAX, fire);

  // Water: the sea's depth, or on land what the ground holds plus any river.
  if (elevation < sea) out[WATER] = Math.min(GENERATED_MAX, (sea - elevation) << 4);
  else out[WATER] = Math.min(GENERATED_MAX, (wetness << 1) + (Math.min(4095, riverDepth) << 6));

  out[HEAT] = Math.min(GENERATED_MAX, (warmth << 4) + ventHeat);

  // Air: thinner with height, thicker where pressure is high.
  out[PRESSURE] = air << 4;
  out[WIND] = ((65535 - (elevation >> 1)) << 3) + (air << 3);

  // Motion: air runs along the lines of equal pressure, turning one way in the top half of the
  // world and the other way in the bottom half, and faster where pressure changes faster.
  let motion = 0;
  let direction = 0;
  if (scale.wind > 0) {
    const gx = layered(layers.air, x + 4, y, 8, 3) - layered(layers.air, x - 4, y, 8, 3);
    const gy = layered(layers.air, x, y + 4, 8, 3) - layered(layers.air, x, y - 4, 8, 3);
    motion = gain(Math.min(65535, hypot(gx, gy) << 4), scale.wind) << 4;
    if (motion > 0) direction = (atan2(gy, gx) + (y < 512 ? 16384 : 49152)) & 0xffff;
  }
  out[MOTION] = motion;
  out[DIRECTION] = direction;

  // Mana: a faint amount everywhere, bright along ley lines, brightest at springs.
  let mana = 0;
  if (scale.mana > 0) {
    mana = layered(layers.mana, x, y, 6, 3) >> 2;
    const off = Math.abs(layered(layers.ley, x, y, 8, 2) - 24576);
    if (off < 400) mana += (400 - off) << 7;
    const spring = noise(layers.spring, x, y, 5) - 62000;
    if (spring > 0) mana += spring << 4;
    mana = gain(Math.min(65535, mana), scale.mana) << 4;
  }
  out[MANA] = mana;
}

/**
 * The kind of land at (x, y), as an index into BIOMES. Derived from the same survey as the
 * cell's values, by fixed rules, first match wins.
 */
export function biomeAt(spec: WorldSpec, x: number, y: number): number {
  checkCell(x, y, 'biomeAt');
  survey(spec, x, y);
  if (elevation < sea) return 0; // ocean
  if (fire > 0) return 9; // volcanic
  if (warmth < SNOW_LINE) return 8; // snow
  if (riverDepth > 0) return 2; // river
  if (elevation > MOUNTAIN_LINE) return 7; // mountain
  if (elevation - sea < COAST_RISE) return 1; // coast
  if (wetness > WETLAND_WET && elevation - sea < WETLAND_RISE) return 3; // wetland
  if (wetness < DESERT_WET) return 6; // desert
  if (wetness > FOREST_WET) return 5; // forest
  return 4; // grassland
}

const cell = new Int32Array(CHANNEL_COUNT);

/** Fills one chunk of a world. Touches no other chunk and reads none. */
export function generateChunk(world: World, spec: WorldSpec, chunk: number): void {
  if (chunk >>> 0 !== chunk || chunk >= CHUNK_COUNT) throw new FieldError('out-of-world', 'generateChunk');
  const views: Int32Array[] = [];
  for (let channel = 0; channel < CHANNEL_COUNT; channel++) views.push(world.chunk(channel, chunk));
  const x0 = (chunk & 15) << 6;
  const y0 = (chunk >> 4) << 6;
  for (let local = 0; local < CHUNK_CELLS; local++) {
    cellValues(spec, x0 | (local & 63), y0 | (local >> 6), cell);
    for (let channel = 0; channel < CHANNEL_COUNT; channel++) views[channel][local] = cell[channel];
  }
}

/**
 * Fills a whole world. order lists the chunks to fill, in any order; left out, it is chunks
 * 0 to 255. The result does not depend on it.
 */
export function generateWorld(world: World, spec: WorldSpec, order?: ArrayLike<number>): void {
  if (order === undefined) {
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) generateChunk(world, spec, chunk);
    return;
  }
  for (let i = 0; i < order.length; i++) generateChunk(world, spec, order[i]);
}
