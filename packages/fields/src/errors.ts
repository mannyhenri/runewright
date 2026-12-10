export type FieldErrorCode = 'out-of-world' | 'out-of-range' | 'bad-argument';

/**
 * Thrown when a request cannot be met: a position outside the world, an amount outside its
 * stated range, or an argument that makes no sense. The world is never changed by a call that
 * throws.
 */
export class FieldError extends RangeError {
  readonly code: FieldErrorCode;
  constructor(code: FieldErrorCode, op: string) {
    super(`${op}: ${code}`);
    this.name = 'FieldError';
    this.code = code;
  }
}
