export type LedgerErrorCode = 'bad-argument' | 'out-of-range' | 'no-trace' | 'log-full' | 'too-many-rules';

/**
 * Thrown when a request makes no sense: an account that does not exist, an amount that is not
 * a whole number from 0 to 2^31 - 1, a rule that was never registered, a question only test
 * mode can answer. The books are never changed by a call that throws.
 *
 * Asking for more energy than an account holds is not an error: see Ledger.transfer.
 */
export class LedgerError extends RangeError {
  readonly code: LedgerErrorCode;
  constructor(code: LedgerErrorCode, op: string) {
    super(`${op}: ${code}`);
    this.name = 'LedgerError';
    this.code = code;
  }
}
