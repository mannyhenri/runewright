// The fixed rule for splitting an amount among several destinations.
//
// Destination i, with weight w[i] out of a total W, is owed amount * w[i] / W, which is rarely
// a whole number. The rule: walk the destinations in the order given, keeping the fraction not
// yet handed out; each destination receives its share rounded down, plus one more unit whenever
// the carried fraction reaches a whole unit. In other words destination i receives
//
//   floor(C[i] * amount / W) - floor(C[i-1] * amount / W),   C[i] = w[0] + ... + w[i]
//
// so the parts always sum to exactly the amount, every part is its exact share rounded down or
// up, and a destination with no weight receives nothing. The result depends only on the amount,
// the weights and their order.
import { type Rem, mulDiv } from '../../fixed/src/index';
import { ACCOUNT_MAX } from './accounts';
import { LedgerError } from './errors';

const R: Rem = { rem: 0 };

/**
 * The sum of the first count weights. Refuses weights that are not whole numbers from 0 to
 * 2^31 - 1 (bad-argument) and weights that together pass 2^31 - 1 (out-of-range).
 */
export function weighTotal(weights: ArrayLike<number>, count: number, op: string): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    const w = weights[i];
    if ((w | 0) !== w || w < 0) throw new LedgerError('bad-argument', op);
    total += w;
  }
  if (total > ACCOUNT_MAX) throw new LedgerError('out-of-range', op);
  return total;
}

/** The rule itself, on inputs already checked: total is the sum of the weights and is not 0. */
export function carve(amount: number, weights: ArrayLike<number>, count: number, total: number, out: Int32Array): void {
  let carried = 0;
  for (let i = 0; i < count; i++) {
    let part = mulDiv(amount, weights[i], total, R);
    const short = total - R.rem;
    if (carried >= short) {
      part += 1;
      carried -= short;
    } else {
      carried += R.rem;
    }
    out[i] = part;
  }
}

/**
 * Splits amount among count destinations in proportion to their weights, writing the parts to
 * out. Returns how much was given out: the whole amount, or 0 when every weight is 0 (or there
 * are no destinations), in which case every part is 0.
 */
export function apportion(amount: number, weights: ArrayLike<number>, count: number, out: Int32Array): number {
  if ((amount | 0) !== amount || amount < 0 || count >>> 0 !== count || count > weights.length || count > out.length) {
    throw new LedgerError('bad-argument', 'apportion');
  }
  const total = weighTotal(weights, count, 'apportion');
  if (total === 0) {
    out.fill(0, 0, count);
    return 0;
  }
  carve(amount, weights, count, total, out);
  return amount;
}
