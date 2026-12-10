// Every failure that random testing has found in the fixed package, reduced to the smallest
// input that showed it. Each entry is [operation, inputs] and is re-checked against the
// big-integer reference on every test run. Add to this list; never remove from it.
export const REGRESSIONS: [string, number[]][] = [
  // Found on the first full run. The input generator produced a bound of 2^31, one past the
  // stated limit, and the reference wrongly expected an answer. The engine was right to refuse:
  // the reference now states the limit, and this case pins the refusal.
  ['Rng.nextInt', [0, 2147483648]],
];
