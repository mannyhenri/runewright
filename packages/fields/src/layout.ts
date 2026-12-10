// How the world is laid out: 1,024 by 1,024 cells in 256 chunks of 64 by 64 cells, nine values
// per cell, and one fixed order in which cells are visited.
//
// The fixed update order is: chunks by chunk number, 0 to 255 (left to right, then top to
// bottom), and inside a chunk, cells by local number, 0 to 4,095 (left to right, then top to
// bottom). It depends only on positions, never on where a chunk is stored or who visits it.
import { type Rem, divInt } from '../../fixed/src/index';
import { FieldError } from './errors';

export const WORLD_SIZE = 1024;
export const CHUNK_SIZE = 64;
export const CHUNKS_PER_SIDE = 16;
export const CHUNK_COUNT = 256;
export const CHUNK_CELLS = 4096;
export const CELL_COUNT = 1048576;

/** The nine values every cell holds: four elements, then energy in its four forms. */
export const CHANNELS = Object.freeze([
  'fire', 'water', 'wind', 'earth', 'heat', 'pressure', 'motion', 'direction', 'mana',
] as const);
export const CHANNEL_COUNT = 9;
export const FIRE = 0;
export const WATER = 1;
export const WIND = 2;
export const EARTH = 3;
export const HEAT = 4;
export const PRESSURE = 5;
/** How much motion energy the cell holds. Its direction is the DIRECTION value. */
export const MOTION = 6;
/** Direction of motion as an angle, 0 to 65535 for one full turn. Not an amount. */
export const DIRECTION = 7;
export const MANA = 8;
export const DIRECTION_MAX = 65535;

/** The eight neighbours, counter-clockwise from +x in steps of an eighth of a turn. */
export const NEIGHBOR_DX = Object.freeze([1, 1, 0, -1, -1, -1, 0, 1]);
export const NEIGHBOR_DY = Object.freeze([0, 1, 1, 1, 0, -1, -1, -1]);

function isIndex(v: number, count: number): boolean {
  return v >>> 0 === v && v < count;
}

/** The number of the cell at (x, y): y * 1024 + x. */
export function cellId(x: number, y: number): number {
  if (!isIndex(x, WORLD_SIZE) || !isIndex(y, WORLD_SIZE)) throw new FieldError('out-of-world', 'cellId');
  return (y << 10) | x;
}

export function cellX(cell: number): number {
  if (!isIndex(cell, CELL_COUNT)) throw new FieldError('out-of-world', 'cellX');
  return cell & 1023;
}

export function cellY(cell: number): number {
  if (!isIndex(cell, CELL_COUNT)) throw new FieldError('out-of-world', 'cellY');
  return cell >> 10;
}

/** The chunk a cell is in, 0 to 255. */
export function chunkOf(cell: number): number {
  if (!isIndex(cell, CELL_COUNT)) throw new FieldError('out-of-world', 'chunkOf');
  return ((cell >> 16) << 4) | ((cell >> 6) & 15);
}

/** The cell's place inside its chunk, 0 to 4095. */
export function localOf(cell: number): number {
  if (!isIndex(cell, CELL_COUNT)) throw new FieldError('out-of-world', 'localOf');
  return (((cell >> 10) & 63) << 6) | (cell & 63);
}

/** The cell at a given place in a given chunk. The inverse of chunkOf and localOf. */
export function cellOfChunkLocal(chunk: number, local: number): number {
  if (!isIndex(chunk, CHUNK_COUNT) || !isIndex(local, CHUNK_CELLS)) {
    throw new FieldError('out-of-world', 'cellOfChunkLocal');
  }
  const y = ((chunk >> 4) << 6) | (local >> 6);
  const x = ((chunk & 15) << 6) | (local & 63);
  return (y << 10) | x;
}

/** The neighbouring cell in one of the eight directions, or -1 if that is off the world. */
export function neighbor(cell: number, direction: number): number {
  if (!isIndex(cell, CELL_COUNT)) throw new FieldError('out-of-world', 'neighbor');
  if (!isIndex(direction, 8)) throw new FieldError('bad-argument', 'neighbor');
  const x = (cell & 1023) + NEIGHBOR_DX[direction];
  const y = (cell >> 10) + NEIGHBOR_DY[direction];
  if (x < 0 || x >= WORLD_SIZE || y < 0 || y >= WORLD_SIZE) return -1;
  return (y << 10) | x;
}

export interface ChunkRange {
  /** First chunk of the range. */
  readonly start: number;
  /** One past the last chunk of the range. */
  readonly end: number;
}

/**
 * Splits the 256 chunks among a number of workers as consecutive ranges whose sizes differ by
 * at most one. Read back in order, the ranges are always chunks 0 to 255: the number of
 * workers changes who visits a chunk, never the order of the cells.
 */
export function partitionChunks(workers: number): ChunkRange[] {
  if (!isIndex(workers, CHUNK_COUNT + 1) || workers === 0) throw new FieldError('bad-argument', 'partitionChunks');
  const out: Rem = { rem: 0 };
  const size = divInt(CHUNK_COUNT, workers, out);
  const parts: ChunkRange[] = [];
  let start = 0;
  for (let w = 0; w < workers; w++) {
    const end = start + size + (w < out.rem ? 1 : 0);
    parts.push(Object.freeze({ start, end }));
    start = end;
  }
  return parts;
}
