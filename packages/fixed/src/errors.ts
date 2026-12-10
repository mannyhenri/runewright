export type FixedErrorCode = 'overflow' | 'divide-by-zero' | 'domain';

/**
 * Thrown when an operation has no exact answer in range: the result would not fit in 32 bits,
 * the divisor is zero, or an input is outside the stated domain. Nothing ever wraps silently.
 */
export class FixedError extends RangeError {
  readonly code: FixedErrorCode;
  constructor(code: FixedErrorCode, op: string) {
    super(`${op}: ${code}`);
    this.name = 'FixedError';
    this.code = code;
  }
}
