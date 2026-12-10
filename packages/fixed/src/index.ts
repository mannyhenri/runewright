// Fixed-point numbers for the simulation: 32-bit integers scaled by 2^16, with exact
// remainders, overflow that is always reported, and a seeded random generator.
export const PACKAGE = '@runewright/fixed';

export { FixedError, type FixedErrorCode } from './errors';
export { I32_MAX, I32_MIN, type Rem, add, sub, neg, abs, addSat, subSat, mulInt, divInt, mulDiv } from './int';
export { FRAC_BITS, ONE, fromInt, floorToInt, mul, div, sqrt, lerp } from './fx';
export { isqrt, hypot, clamp } from './math';
export { TURN, SIN_MAX_ERROR_ULPS, ATAN2_MAX_ERROR_UNITS, sin, cos, atan2 } from './trig';
export { hash32, hashCoords, seedFromText, Rng } from './rng';
