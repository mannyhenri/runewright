// 64-bit products built from 16-bit halves with 32-bit integer operations only.
// Results are left in HI and LO so the hot paths allocate nothing.

/** High 32 bits of the last product. */
export let HI = 0;
/** Low 32 bits of the last product. */
export let LO = 0;

/** Signed 64-bit product of two int32 values. HI is a signed int32, LO the low word as an int32. */
export function smulWide(a: number, b: number): void {
  const al = a & 0xffff;
  const ah = a >> 16;
  const bl = b & 0xffff;
  const bh = b >> 16;
  const ll = Math.imul(al, bl);
  const lh = Math.imul(al, bh);
  const hl = Math.imul(ah, bl);
  const mid = (ll >>> 16) + (lh & 0xffff) + (hl & 0xffff);
  LO = ((mid & 0xffff) << 16) | (ll & 0xffff);
  HI = (Math.imul(ah, bh) + (lh >> 16) + (hl >> 16) + (mid >>> 16)) | 0;
}

/** Unsigned 64-bit product of two values in 0..2^32-1. HI and LO are unsigned, 0..2^32-1. */
export function umulWide(a: number, b: number): void {
  const al = a & 0xffff;
  const ah = a >>> 16;
  const bl = b & 0xffff;
  const bh = b >>> 16;
  const ll = Math.imul(al, bl) >>> 0;
  const lh = Math.imul(al, bh) >>> 0;
  const hl = Math.imul(ah, bl) >>> 0;
  const mid = (ll >>> 16) + (lh & 0xffff) + (hl & 0xffff);
  LO = (((mid & 0xffff) << 16) | (ll & 0xffff)) >>> 0;
  HI = (Math.imul(ah, bh) >>> 0) + (lh >>> 16) + (hl >>> 16) + (mid >>> 16);
}
