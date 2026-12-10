// Step 1: the fixed-point number system.
// Every operation the fixed package exports is checked against an exact big-integer reference
// on ten million random inputs, and Node and the test browser must produce identical results.
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import * as fixed from '../packages/fixed/src/index';
import { Rng } from '../packages/fixed/src/index';
import {
  OPS, Rand, evaluate, exportedConstants, exportedOperations, fixedDigest, seedOf, type Outcome,
} from './lib/fixed-ops';
import { BigRng, REF, measured, type Check } from './lib/fixed-reference';
import { REGRESSIONS } from './lib/fixed-regressions';

const INPUTS = 10_000_000;
const DIGEST_INPUTS = 1_000_000;
const ROOT = join(import.meta.dirname, '..');

const CONSTANTS: Record<string, unknown> = {
  PACKAGE: '@runewright/fixed',
  FRAC_BITS: 16,
  ONE: 65536,
  I32_MAX: 2147483647,
  I32_MIN: -2147483648,
  TURN: 65536,
  SIN_MAX_ERROR_ULPS: 1,
  ATAN2_MAX_ERROR_UNITS: 1,
};

/** Shrinks a failing input toward zero while it still fails, so the report is the smallest case. */
function shrink(args: number[], fails: (a: number[]) => boolean): number[] {
  let best = args.slice();
  for (let progress = true; progress; ) {
    progress = false;
    for (let i = 0; i < best.length; i++) {
      const v = best[i];
      for (const c of [0, 1, -1, Math.trunc(v / 2), v > 0 ? v - 1 : v + 1]) {
        if (c === v || Math.abs(c) >= Math.abs(v)) continue;
        const trial = best.slice();
        trial[i] = c;
        if (fails(trial)) {
          best = trial;
          progress = true;
          break;
        }
      }
    }
  }
  return best;
}

function runAgainstReference(name: string, count: number): Record<string, number> {
  const spec = OPS[name];
  const check: Check = REF[name];
  const o: Outcome = { value: 0, rem: 0, error: '' };
  const r = new Rand(seedOf(name) ^ 0x51ed270b);
  const tally: Record<string, number> = { returned: 0 };
  for (let k = 0; k < count; k++) {
    const args = spec.gen(r);
    evaluate(spec, args, o);
    const failed = check(args, o);
    if (failed !== null) {
      const smallest = shrink(args, (a) => {
        evaluate(spec, a, o);
        return check(a, o) !== null;
      });
      evaluate(spec, smallest, o);
      throw new Error(
        `${name}(${args.join(', ')}): ${failed}\nsmallest failing case: ${name}(${smallest.join(', ')}): ${check(smallest, o)}`,
      );
    }
    if (o.error === '') tally.returned++;
    else tally[o.error] = (tally[o.error] ?? 0) + 1;
  }
  return tally;
}

test('the reference, the call table and the package exports name the same operations', () => {
  const exported = exportedOperations(fixed);
  expect(exported.length).toBeGreaterThan(0);
  expect(Object.keys(OPS).sort()).toEqual(exported);
  expect(Object.keys(REF).sort()).toEqual(exported);
});

test('the package states its constants', () => {
  expect(exportedConstants(fixed)).toEqual(Object.keys(CONSTANTS).sort());
  for (const [name, value] of Object.entries(CONSTANTS)) {
    expect((fixed as Record<string, unknown>)[name], name).toBe(value);
  }
});

for (const name of Object.keys(REF)) {
  test(`${name} matches the big-integer reference on ${INPUTS.toLocaleString('en-US')} random inputs`, () => {
    test.setTimeout(900_000);
    const tally = runAgainstReference(name, INPUTS);
    const total = Object.values(tally).reduce((a, b) => a + b, 0);
    expect(total).toBe(INPUTS);
    let line = `${name}: ${JSON.stringify(tally)}`;
    if (name === 'sin') line += ` max error ${(Number(measured.sinMaxErrorQ64) / 2 ** 48).toFixed(4)} ulp`;
    if (name === 'cos') line += ` max error ${(Number(measured.cosMaxErrorQ64) / 2 ** 48).toFixed(4)} ulp`;
    console.log(`MEASURED ${line}`);
  });
}

test('sin and cos are within the stated bound at every one of the 65,536 angles', () => {
  const o: Outcome = { value: 0, rem: 0, error: '' };
  const failures: string[] = [];
  for (const name of ['sin', 'cos']) {
    for (let a = 0; a < 65536; a++) {
      evaluate(OPS[name], [a], o);
      const failed = REF[name]([a], o);
      if (failed !== null) failures.push(`${name}(${a}): ${failed}`);
    }
  }
  expect(failures).toEqual([]);
  expect(fixed.sin(0)).toBe(0);
  expect(fixed.sin(16384)).toBe(65536);
  expect(fixed.sin(32768)).toBe(0);
  expect(fixed.sin(49152)).toBe(-65536);
  expect(fixed.cos(0)).toBe(65536);
  expect(fixed.cos(16384)).toBe(0);
  expect(fixed.cos(32768)).toBe(-65536);
  console.log(
    `MEASURED exhaustive: sin max error ${(Number(measured.sinMaxErrorQ64) / 2 ** 48).toFixed(4)} ulp, ` +
      `cos max error ${(Number(measured.cosMaxErrorQ64) / 2 ** 48).toFixed(4)} ulp`,
  );
});

test('atan2 returns the exact angle on the eight compass directions', () => {
  const cases: [number, number, number][] = [
    [0, 1, 0], [1, 1, 8192], [1, 0, 16384], [1, -1, 24576],
    [0, -1, 32768], [-1, -1, 40960], [-1, 0, 49152], [-1, 1, 57344],
  ];
  for (const [y, x, angle] of cases) {
    expect(fixed.atan2(y, x), `atan2(${y}, ${x})`).toBe(angle);
    expect(fixed.atan2(y * 2147483647, x * 2147483647), `atan2 at full range`).toBe(angle);
  }
});

test(`one generator stream matches the reference for ${INPUTS.toLocaleString('en-US')} consecutive outputs`, () => {
  test.setTimeout(900_000);
  const g = new Rng(0xc0ffee);
  const ref = new BigRng(0xc0ffeen);
  for (let k = 0; k < INPUTS; k++) {
    const got = g.nextU32();
    if (got !== Number(ref.next())) throw new Error(`output ${k} differs: ${got}`);
  }
});

test('the generator is spread evenly and forks do not repeat the parent', () => {
  const g = new Rng(7);
  const buckets = new Array(16).fill(0);
  const N = 1_600_000;
  for (let k = 0; k < N; k++) buckets[g.nextInt(16)]++;
  for (const b of buckets) expect(Math.abs(b - N / 16)).toBeLessThan(N / 16 / 50);
  const parent = new Rng(7);
  const child = parent.fork(1);
  const other = parent.fork(2);
  const seen = new Set<number>();
  for (let k = 0; k < 1000; k++) {
    seen.add(parent.nextU32());
    seen.add(child.nextU32());
    seen.add(other.nextU32());
  }
  expect(seen.size).toBeGreaterThan(2990);
});

test('hand-checked cases', () => {
  const out = { rem: 0 };
  expect(fixed.mul(fixed.ONE, fixed.ONE, out)).toBe(fixed.ONE);
  expect(out.rem).toBe(0);
  // 1.5 * 0.5 = 0.75
  expect(fixed.mul(98304, 32768, out)).toBe(49152);
  expect(out.rem).toBe(0);
  // 1 / 3 = 21845 units and 1 unit of 3 left over: 65536 * 65536 = 21845 * 196608 + 65536
  expect(fixed.div(fixed.ONE, 3 * fixed.ONE, out)).toBe(21845);
  expect(out.rem).toBe(65536);
  // -7 / 2 with a remainder that is never negative: -7 = -4 * 2 + 1
  expect(fixed.divInt(-7, 2, out)).toBe(-4);
  expect(out.rem).toBe(1);
  // sqrt(2) = 1.41421356..., floor(1.41421356 * 65536) = 92681
  expect(fixed.sqrt(2 * fixed.ONE)).toBe(92681);
  expect(fixed.hypot(3, 4)).toBe(5);
  expect(() => fixed.add(2147483647, 1)).toThrow(fixed.FixedError);
  expect(() => fixed.div(1, 0, out)).toThrow(/divide-by-zero/);
  expect(() => fixed.sqrt(-1)).toThrow(/domain/);
});

test('every failure once found by random testing still passes', () => {
  const o: Outcome = { value: 0, rem: 0, error: '' };
  for (const [name, args] of REGRESSIONS) {
    evaluate(OPS[name], args, o);
    expect(REF[name](args, o), `${name}(${args.join(', ')})`).toBeNull();
  }
});

test('Node and the test browser give identical results for every operation', async ({ page }) => {
  test.setTimeout(900_000);
  const node = fixedDigest(DIGEST_INPUTS);
  expect(Object.keys(node).sort()).toEqual(exportedOperations(fixed));
  await page.goto('/');
  const browser = await page.evaluate(
    async ([path, n]) => (await import(/* @vite-ignore */ path as string)).fixedDigest(n),
    [`/@fs${join(ROOT, 'tests/lib/fixed-ops.ts')}`, DIGEST_INPUTS] as const,
  );
  expect(browser).toEqual(node);
  console.log(
    `MEASURED Node and browser agree on ${Object.keys(node).length} operations, ` +
      `${DIGEST_INPUTS.toLocaleString('en-US')} inputs each`,
  );
});
