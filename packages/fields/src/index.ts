// The 1,024 by 1,024 chunked world grid and its generator (step 2).
// Simulation package: fixed-point integers only, no floating point.
export const PACKAGE = '@runewright/fields';

export { FieldError, type FieldErrorCode } from './errors';
export {
  WORLD_SIZE, CHUNK_SIZE, CHUNKS_PER_SIDE, CHUNK_COUNT, CHUNK_CELLS, CELL_COUNT, CHANNELS, CHANNEL_COUNT,
  FIRE, WATER, WIND, EARTH, HEAT, PRESSURE, MOTION, DIRECTION, MANA, DIRECTION_MAX, NEIGHBOR_DX, NEIGHBOR_DY,
  type ChunkRange, cellId, cellX, cellY, chunkOf, localOf, cellOfChunkLocal, neighbor, partitionChunks,
} from './layout';
export { World } from './world';
export {
  GENERATED_MAX, PARAMS, BIOMES, type Knob, type WorldSpec, worldSpec, cellValues, biomeAt, generateChunk,
  generateWorld,
} from './generate';
