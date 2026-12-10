// Step 1: the lint rule that forbids floating point in simulation packages.
import { test, expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXACT_KERNEL, RULES, lintSimulation, lintText, simulationPackages } from '../tools/float-lint';

const ROOT = join(import.meta.dirname, '..');
const SIMULATION = ['elements', 'fields', 'fixed', 'fuzz', 'ledger', 'life', 'replay', 'runes', 'spells'];

/** One or more offending snippets for every rule. Each must be reported under that rule. */
const BAD: [rule: string, code: string][] = [
  ['float-literal', 'export const a = 0.5;'],
  ['float-literal', 'export const a = 1e-3;'],
  ['float-literal', 'export const a = 9007199254740993;'],
  ['division', 'export const f = (a: number, b: number) => a / b;'],
  ['division', 'export function f(a: number) { a /= 2; return a; }'],
  ['division', 'export const f = (a: any, b: bigint) => a / b;'],
  ['multiplication', 'export const f = (a: number, b: number) => a * b;'],
  ['multiplication', 'export function f(a: number) { a *= 3; return a; }'],
  ['exponent', 'export const f = (a: number) => a ** 2;'],
  ['math-member', 'export const f = (a: number) => Math.sqrt(a);'],
  ['math-member', 'export const f = (a: number) => Math.floor(a);'],
  ['math-member', 'export const f = () => Math.random();'],
  ['math-member', 'export const f = () => Math.PI;'],
  ['math-member', "export const f = (a: number) => Math['sin'](a);"],
  ['math-member', 'const m = Math; export const f = (a: number) => m.sin(a);'],
  ['float-global', 'export const a = new Float64Array(4);'],
  ['float-global', 'export const a = new Float32Array(4);'],
  ['float-global', "export const a = parseFloat('1.5');"],
  ['float-global', 'export const a = NaN;'],
  ['float-global', 'export const a = Infinity;'],
  ['float-global', 'export function f(a: Float64Array) { return a.length; }'],
  ['float-method', 'export const f = (a: number) => a.toFixed(2);'],
  ['float-method', 'export const f = (v: DataView) => v.getFloat64(0);'],
  ['number-member', 'export const a = Number.EPSILON;'],
  ['number-member', "export const a = Number.parseFloat('2');"],
  ['clock', 'export const a = Date.now();'],
  ['clock', 'export const a = performance.now();'],
  ['exact-marker', 'export const f = (a: number, b: number) => a / b; // exact: not allowed here'],
];

/** Integer code that must pass untouched. */
const GOOD = `
export const HEX = 0x7fffffff;
export const BIG = 0x3243f6a8885a308dn;
export const E = 0xe5;
export function f(a: number, b: number): number {
  let x = (a + b) | 0;
  x = Math.imul(x, 3) >>> 0;
  x = x % 7;
  x -= Math.max(a, Math.min(b, Math.abs(x)));
  return (x << 2) ^ Math.clz32(x) ^ (Number.isInteger(x) ? 1 : 0);
}
export function g(a: bigint, b: bigint): bigint {
  let p = a * b;
  p /= 3n;
  p *= 2n;
  return (p ** 2n) / (a + 1n) + BigInt(Number(p % 5n));
}
export const pattern = /a\\/b*/;
export const text = 'a / b * 0.5';
export const view = new Int32Array(8);
`;

test('the simulation packages are the nine named in CLAUDE.md', () => {
  expect(simulationPackages(ROOT)).toEqual(SIMULATION);
  const all = readdirSync(join(ROOT, 'packages')).filter((d) => !d.startsWith('.')).sort();
  const kinds = all.map((p) => JSON.parse(readFileSync(join(ROOT, 'packages', p, 'package.json'), 'utf8')).runewright.kind);
  expect(all.filter((_, i) => kinds[i] === 'simulation')).toEqual(SIMULATION);
  expect(all.filter((_, i) => kinds[i] === 'drawing')).toEqual(['canvas', 'render', 'sandbox']);
});

test('every rule has an offending snippet and every snippet is caught under its rule', () => {
  expect([...new Set(BAD.map(([rule]) => rule))].sort()).toEqual(Object.keys(RULES).sort());
  for (const [rule, code] of BAD) {
    const found = lintText(code).violations.map((v) => v.rule);
    expect(found, code).toContain(rule);
  }
});

test('integer and big-integer code passes', () => {
  expect(lintText(GOOD).violations).toEqual([]);
});

const result = lintSimulation(ROOT);

for (const name of SIMULATION) {
  test(`simulation package ${name} contains no floating-point operation`, () => {
    const prefix = `packages/${name}/src/`;
    expect(result.files.filter((f) => f.startsWith(prefix)).length).toBeGreaterThan(0);
    expect(result.violations.filter((v) => v.file.startsWith(prefix))).toEqual([]);
  });
}

test('exact-arithmetic markers exist only in the one kernel file', () => {
  expect(EXACT_KERNEL).toEqual(['packages/fixed/src/exact.ts']);
  expect(result.exactLines.length).toBeGreaterThan(0);
  expect([...new Set(result.exactLines.map((l) => l.file))]).toEqual(EXACT_KERNEL);
  // The kernel is three one-line primitives. Growing it needs a deliberate change here.
  expect(result.exactLines.length).toBe(3);
});

test('the lint command passes on this repository and is part of the build', () => {
  const out = execFileSync('node', ['tools/float-lint.ts'], { cwd: ROOT, encoding: 'utf8' });
  expect(out).toMatch(/0 violations/);
  const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts;
  expect(scripts.lint).toBe('node tools/float-lint.ts');
  expect(scripts.build.startsWith('npm run lint && ')).toBe(true);
});

test('the lint command fails when a simulation package uses floating point', () => {
  const root = test.info().outputPath('float-fixture');
  for (const [name, kind, code] of [
    ['heat', 'simulation', 'export const half = (a: number) => a / 2;\n'],
    ['paint', 'drawing', 'export const half = (a: number) => a / 2 + 0.5;\n'],
  ]) {
    mkdirSync(join(root, 'packages', name, 'src'), { recursive: true });
    writeFileSync(join(root, 'packages', name, 'package.json'), JSON.stringify({ name, runewright: { kind } }));
    writeFileSync(join(root, 'packages', name, 'src', 'index.ts'), code);
  }
  const run = spawnSync('node', [join(ROOT, 'tools/float-lint.ts'), '--root', root], { encoding: 'utf8' });
  expect(run.status).toBe(1);
  expect(run.stdout + run.stderr).toContain('packages/heat/src/index.ts:1');
  expect(run.stdout + run.stderr).toContain('division');
  // Drawing packages may use floating point.
  expect(run.stdout + run.stderr).not.toContain('packages/paint');
});
