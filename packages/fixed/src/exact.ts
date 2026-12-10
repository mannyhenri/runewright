// The exact-arithmetic kernel. JavaScript has no integer divide and no integer multiply wider
// than 32 bits, so these three primitives use the number operators on values for which the
// result is provably the exact integer. They are the only lines in any simulation package
// allowed to do so (the float lint rule enforces that), and each is checked against a
// big-integer reference through the operations built on it.
//
// Why they are exact: every integer below 2^53 is represented exactly, and IEEE 754 division
// is correctly rounded. For integers 0 <= x < 2^53 and y >= 1 the true quotient differs from
// the nearest larger integer n by at least 1/y, while rounding moves it by at most
// n * 2^-53 <= (x / y) * 2^-53 < 1/y. So the rounded quotient never reaches n, and taking the
// floor (or truncating) gives the true integer quotient.

/** Truncated quotient of two int32 values, b not zero. Wraps only for -2^31 / -1; callers exclude it. */
export function divTrunc32(a: number, b: number): number {
  return (a / b) | 0; // exact: int32 operands, see proof above
}

/** floor(x / y) for integers 0 <= x < 2^53 and 1 <= y < 2^53. */
export function divFloor53(x: number, y: number): number {
  return Math.floor(x / y); // exact: operands below 2^53, see proof above
}

/** x * y for non-negative integers whose product is below 2^53. */
export function mul53(x: number, y: number): number {
  return x * y; // exact: the product is an integer below 2^53
}
