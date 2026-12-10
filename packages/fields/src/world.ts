// The world grid. Each of the nine values has one block of 32-bit integers; a chunk is a run of
// 4,096 of them. Which run a chunk gets (its slot) is free to vary and never shows from outside.
import { lerp } from '../../fixed/src/index';
import { FieldError } from './errors';
import {
  CELL_COUNT, CHANNEL_COUNT, CHUNK_CELLS, CHUNK_COUNT, DIRECTION, DIRECTION_MAX, WORLD_SIZE,
} from './layout';

const LAST = (WORLD_SIZE - 1) << 16;

export class World {
  private readonly slots: Int32Array;
  private readonly data: Int32Array[] = [];
  private readonly views: Int32Array[] = [];

  /**
   * An empty world. slots says where each chunk is stored: chunk i lives in slot slots[i]. It
   * must hold each of 0 to 255 once. Left out, chunk i lives in slot i.
   */
  constructor(slots?: ArrayLike<number>) {
    this.slots = new Int32Array(CHUNK_COUNT);
    const taken = new Uint8Array(CHUNK_COUNT);
    if (slots !== undefined && slots.length !== CHUNK_COUNT) throw new FieldError('bad-argument', 'World');
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const slot = slots === undefined ? chunk : slots[chunk];
      if (slot >>> 0 !== slot || slot >= CHUNK_COUNT || taken[slot] !== 0) throw new FieldError('bad-argument', 'World');
      taken[slot] = 1;
      this.slots[chunk] = slot;
    }
    for (let channel = 0; channel < CHANNEL_COUNT; channel++) {
      const block = new Int32Array(CELL_COUNT);
      this.data.push(block);
      for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
        const from = this.slots[chunk] << 12;
        this.views.push(block.subarray(from, from + CHUNK_CELLS));
      }
    }
  }

  /** The slot a chunk is stored in. */
  slotOf(chunk: number): number {
    if (chunk >>> 0 !== chunk || chunk >= CHUNK_COUNT) throw new FieldError('out-of-world', 'slotOf');
    return this.slots[chunk];
  }

  /** One value of the cell at (x, y). */
  get(channel: number, x: number, y: number): number {
    if (channel >>> 0 !== channel || channel >= CHANNEL_COUNT) throw new FieldError('bad-argument', 'get');
    if (x >>> 0 !== x || x >= WORLD_SIZE || y >>> 0 !== y || y >= WORLD_SIZE) throw new FieldError('out-of-world', 'get');
    return this.data[channel][(this.slots[((y >> 6) << 4) | (x >> 6)] << 12) | ((y & 63) << 6) | (x & 63)];
  }

  /**
   * Sets one value of the cell at (x, y). Amounts are whole numbers from 0 to 2^31 - 1 and a
   * direction is from 0 to 65535; anything else is refused and the world is left as it was.
   */
  set(channel: number, x: number, y: number, value: number): void {
    if (channel >>> 0 !== channel || channel >= CHANNEL_COUNT) throw new FieldError('bad-argument', 'set');
    if (x >>> 0 !== x || x >= WORLD_SIZE || y >>> 0 !== y || y >= WORLD_SIZE) throw new FieldError('out-of-world', 'set');
    if ((value | 0) !== value || value < 0 || (channel === DIRECTION && value > DIRECTION_MAX)) {
      throw new FieldError('out-of-range', 'set');
    }
    this.data[channel][(this.slots[((y >> 6) << 4) | (x >> 6)] << 12) | ((y & 63) << 6) | (x & 63)] = value;
  }

  /**
   * A smooth reading between cells. fx and fy are fixed-point positions (65536 per cell, a whole
   * number being a cell centre). The value is blended from the four cells around the position,
   * first along x and then along y, each blend rounding down; past an edge, the edge value
   * holds. The result always lies between the smallest and largest of the four cells.
   * A direction is an angle, not an amount, and cannot be sampled this way.
   */
  sample(channel: number, fx: number, fy: number): number {
    if (channel >>> 0 !== channel || channel >= CHANNEL_COUNT || channel === DIRECTION) {
      throw new FieldError('bad-argument', 'sample');
    }
    if ((fx | 0) !== fx || (fy | 0) !== fy) throw new FieldError('bad-argument', 'sample');
    const cx = fx < 0 ? 0 : fx > LAST ? LAST : fx;
    const cy = fy < 0 ? 0 : fy > LAST ? LAST : fy;
    const x0 = cx >> 16;
    const y0 = cy >> 16;
    const x1 = x0 < WORLD_SIZE - 1 ? x0 + 1 : x0;
    const y1 = y0 < WORLD_SIZE - 1 ? y0 + 1 : y0;
    const tx = cx & 0xffff;
    const block = this.data[channel];
    const row0 = this.slots[((y0 >> 6) << 4) | (x0 >> 6)] << 12;
    const row0b = this.slots[((y0 >> 6) << 4) | (x1 >> 6)] << 12;
    const row1 = this.slots[((y1 >> 6) << 4) | (x0 >> 6)] << 12;
    const row1b = this.slots[((y1 >> 6) << 4) | (x1 >> 6)] << 12;
    const top = lerp(block[row0 | ((y0 & 63) << 6) | (x0 & 63)], block[row0b | ((y0 & 63) << 6) | (x1 & 63)], tx);
    const bottom = lerp(block[row1 | ((y1 & 63) << 6) | (x0 & 63)], block[row1b | ((y1 & 63) << 6) | (x1 & 63)], tx);
    return lerp(top, bottom, cy & 0xffff);
  }

  /**
   * The 4,096 values of one chunk, in local order, as a live view: the fast path for stepping
   * the world a chunk at a time. Values written through it are not checked.
   */
  chunk(channel: number, chunk: number): Int32Array {
    if (channel >>> 0 !== channel || channel >= CHANNEL_COUNT) throw new FieldError('bad-argument', 'chunk');
    if (chunk >>> 0 !== chunk || chunk >= CHUNK_COUNT) throw new FieldError('out-of-world', 'chunk');
    return this.views[(channel << 8) | chunk];
  }
}
