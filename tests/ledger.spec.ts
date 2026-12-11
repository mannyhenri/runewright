// Step 3: the energy ledger.
// The only way to change energy is a transfer from one account to another. These tests check
// the ledger against a plain reference model on one hundred million random transfers and
// splits, plant leaks and require the trace to find them, and measure what checking costs.
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import {
  CELL_COUNT, CHUNK_COUNT, HEAT, MANA, MOTION, PRESSURE, World, cellOfChunkLocal, chunkOf, generateWorld,
  localOf, worldSpec,
} from '../packages/fields/src/index';
import * as ledgerPackage from '../packages/ledger/src/index';
import {
  ACCOUNT_COUNT, ACCOUNT_MAX, FORMS, FORM_COUNT, FORM_HEAT, FORM_MANA, FORM_MOTION, FORM_PRESSURE,
  LEAK_LIMIT, LOG_LIMIT, Ledger, LedgerError, RULE_LIMIT, STORES, STORE_CHANNEL, STORE_COUNT, STORE_FORM,
  STORE_HEAT, STORE_LATENT, STORE_MANA, STORE_MOTION, STORE_PRESSURE, account, accountCell, accountForm,
  accountStore, apportion, type Check,
} from '../packages/ledger/src/index';
import { Rand, exportedConstants, exportedOperations } from './lib/fixed-ops';
import {
  RefLedger, SCENARIOS, ledgerDigest, refApportion, runCase, runScenario, shrinkCase, type Case, type Tally,
} from './lib/ledger-ops';
import { REGRESSIONS } from './lib/ledger-regressions';

const ROOT = join(import.meta.dirname, '..');
const OPS_PER_SCENARIO = 10_000_000;
const CHECK_EVERY = 250_000;
const DIGEST_OPS = 200_000;

/** Every operation the package exports, and the test below that covers it. */
const COVERED: Record<string, string> = {
  account: 'account numbering',
  accountCell: 'account numbering',
  accountStore: 'account numbering',
  accountForm: 'account numbering',
  apportion: 'apportion',
  'Ledger.rule': 'rules',
  'Ledger.ruleName': 'rules',
  'Ledger.ruleCount': 'rules',
  'Ledger.transfers': 'rules',
  'Ledger.traced': 'test mode log',
  'Ledger.trace': 'test mode log',
  'Ledger.balance': 'opening balances',
  'Ledger.storeTotal': 'opening balances',
  'Ledger.formTotal': 'opening balances',
  'Ledger.total': 'opening balances',
  'Ledger.view': 'opening balances',
  'Ledger.transfer': 'random transfers and splits',
  'Ledger.transferExact': 'random transfers and splits',
  'Ledger.split': 'random transfers and splits',
  'Ledger.check': 'planted leaks',
  'Ledger.audit': 'planted leaks',
};

const CONSTANTS: Record<string, unknown> = {
  PACKAGE: '@runewright/ledger',
  FORMS: ['heat', 'pressure', 'motion', 'mana'],
  FORM_COUNT: 4,
  FORM_HEAT: 0,
  FORM_PRESSURE: 1,
  FORM_MOTION: 2,
  FORM_MANA: 3,
  STORES: ['heat', 'latent', 'pressure', 'motion', 'mana'],
  STORE_COUNT: 5,
  STORE_HEAT: 0,
  STORE_LATENT: 1,
  STORE_PRESSURE: 2,
  STORE_MOTION: 3,
  STORE_MANA: 4,
  // Latent energy held in matter is counted under heat.
  STORE_FORM: [0, 0, 1, 2, 3],
  // Where each store lives in the world grid; latent is kept by the ledger itself.
  STORE_CHANNEL: [HEAT, -1, PRESSURE, MOTION, MANA],
  ACCOUNT_COUNT: 5 * 1048576,
  ACCOUNT_MAX: 2147483647,
  RULE_LIMIT: 256,
  LEAK_LIMIT: 64,
  LOG_LIMIT: 33554432,
};

const ENERGY_STORES = [STORE_HEAT, STORE_PRESSURE, STORE_MOTION, STORE_MANA];

/** A world whose four energy fields hold seeded values below `top` everywhere. */
function filledWorld(seed: number, top: number): World {
  const world = new World();
  const r = new Rand(seed);
  for (const store of ENERGY_STORES) {
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const v = world.chunk(STORE_CHANNEL[store], chunk);
      for (let i = 0; i < v.length; i++) v[i] = r.below(top);
    }
  }
  return world;
}

function cloneWorld(src: World): World {
  const dst = new World();
  for (let channel = 0; channel < 9; channel++) {
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) dst.chunk(channel, chunk).set(src.chunk(channel, chunk));
  }
  return dst;
}

function sumStore(ledger: Ledger, store: number): number {
  let s = 0;
  for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
    const v = ledger.view(store, chunk);
    for (let i = 0; i < v.length; i++) s += v[i];
  }
  return s;
}

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    if (e instanceof LedgerError) return e.code;
    throw e;
  }
  return 'returned';
}

test('the package exports exactly the covered operations and the stated constants', () => {
  expect(exportedOperations(ledgerPackage)).toEqual(Object.keys(COVERED).sort());
  expect(exportedConstants(ledgerPackage)).toEqual(Object.keys(CONSTANTS).sort());
  for (const [name, value] of Object.entries(CONSTANTS)) {
    expect((ledgerPackage as Record<string, unknown>)[name], name).toEqual(value);
  }
  expect(FORMS.length).toBe(FORM_COUNT);
  expect(STORES.length).toBe(STORE_COUNT);
  expect([FORM_HEAT, FORM_PRESSURE, FORM_MOTION, FORM_MANA].map((f) => FORMS[f])).toEqual(['heat', 'pressure', 'motion', 'mana']);
  // Every form has at least one store, and every store has exactly one form.
  expect([...new Set(STORE_FORM)].sort()).toEqual([0, 1, 2, 3]);
});

test('account numbering: an account is a cell and a store, and every pair has one number', () => {
  const r = new Rand(11);
  const cells = [0, 1, 1023, 1024, CELL_COUNT - 1];
  for (let i = 0; i < 20000; i++) cells.push(r.below(CELL_COUNT));
  const seen = new Set<number>();
  const bad: string[] = [];
  for (const cell of cells) {
    for (let store = 0; store < STORE_COUNT; store++) {
      const a = account(cell, store);
      if (a >>> 0 !== a || a >= ACCOUNT_COUNT) bad.push(`account(${cell}, ${store}) = ${a}`);
      if (accountCell(a) !== cell || accountStore(a) !== store || accountForm(a) !== STORE_FORM[store]) {
        bad.push(`account(${cell}, ${store}) does not read back`);
      }
      seen.add(a);
    }
  }
  expect(bad).toEqual([]);
  expect(seen.size).toBe(new Set(cells).size * STORE_COUNT);
  expect(accountForm(account(5, STORE_LATENT))).toBe(FORM_HEAT);
  for (const [cell, store] of [[-1, 0], [CELL_COUNT, 0], [0, -1], [0, STORE_COUNT], [0.5, 0], [0, 1.5]]) {
    expect(codeOf(() => account(cell, store)), `account(${cell}, ${store})`).toBe('bad-argument');
  }
  for (const a of [-1, ACCOUNT_COUNT, 0.5]) {
    expect(codeOf(() => accountCell(a))).toBe('bad-argument');
    expect(codeOf(() => accountStore(a))).toBe('bad-argument');
    expect(codeOf(() => accountForm(a))).toBe('bad-argument');
  }
});

test('opening balances: a generated world becomes the opening books, unit for unit', () => {
  test.setTimeout(300_000);
  const world = new World();
  generateWorld(world, worldSpec('opening-books', {}));
  const sums = [0, 0, 0, 0, 0];
  for (const store of ENERGY_STORES) {
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const v = world.chunk(STORE_CHANNEL[store], chunk);
      for (let i = 0; i < v.length; i++) sums[store] += v[i];
    }
  }
  const ledger = new Ledger(world);
  expect(ledger.traced()).toBe(false);
  for (let store = 0; store < STORE_COUNT; store++) {
    expect(ledger.storeTotal(store), STORES[store]).toBe(sums[store]);
    expect(sumStore(ledger, store), STORES[store]).toBe(sums[store]);
  }
  expect(sums[STORE_LATENT]).toBe(0);
  expect(ledger.formTotal(FORM_HEAT)).toBe(sums[STORE_HEAT] + sums[STORE_LATENT]);
  expect(ledger.formTotal(FORM_PRESSURE)).toBe(sums[STORE_PRESSURE]);
  expect(ledger.formTotal(FORM_MOTION)).toBe(sums[STORE_MOTION]);
  expect(ledger.formTotal(FORM_MANA)).toBe(sums[STORE_MANA]);
  expect(ledger.total()).toBe(sums.reduce((a, b) => a + b, 0));
  expect(ledger.total()).toBeGreaterThan(0);
  const r = new Rand(5);
  const wrong: string[] = [];
  for (let i = 0; i < 100000; i++) {
    const cell = r.below(CELL_COUNT);
    const store = r.below(STORE_COUNT);
    const want = store === STORE_LATENT ? 0 : world.get(STORE_CHANNEL[store], cell & 1023, cell >> 10);
    const a = account(cell, store);
    if (ledger.balance(a) !== want) wrong.push(`balance(${a})`);
    if (ledger.view(store, chunkOf(cell))[localOf(cell)] !== want) wrong.push(`view(${a})`);
  }
  expect(wrong).toEqual([]);
  const check = ledger.check();
  expect(check.ok).toBe(true);
  expect(check.drift).toBe(0);
  expect(check.total).toBe(ledger.total());
  console.log(
    `MEASURED opening books of a generated world: total ${ledger.total()} ` +
      `(heat ${sums[STORE_HEAT]}, pressure ${sums[STORE_PRESSURE]}, motion ${sums[STORE_MOTION]}, mana ${sums[STORE_MANA]})`,
  );

  // A world holding an impossible value cannot be opened.
  const broken = new World();
  broken.chunk(HEAT, 7)[9] = -1;
  expect(codeOf(() => new Ledger(broken))).toBe('out-of-range');
  expect(codeOf(() => ledger.balance(-1))).toBe('bad-argument');
  expect(codeOf(() => ledger.balance(ACCOUNT_COUNT))).toBe('bad-argument');
  expect(codeOf(() => ledger.storeTotal(STORE_COUNT))).toBe('bad-argument');
  expect(codeOf(() => ledger.formTotal(FORM_COUNT))).toBe('bad-argument');
  expect(codeOf(() => ledger.view(STORE_COUNT, 0))).toBe('bad-argument');
  expect(codeOf(() => ledger.view(0, CHUNK_COUNT))).toBe('bad-argument');
});

test('hand-checked transfers: overdraw is reduced or refused, nothing is created or lost', () => {
  const world = new World();
  world.set(HEAT, 0, 0, 100);
  world.set(HEAT, 1, 0, ACCOUNT_MAX - 10);
  world.set(MOTION, 0, 0, 40);
  const ledger = new Ledger(world, { trace: true });
  const rule = ledger.rule('by-hand');
  const a = account(0, STORE_HEAT);
  const b = account(1, STORE_HEAT);
  const c = account(2, STORE_HEAT);
  const total = ACCOUNT_MAX - 10 + 140;
  expect(ledger.total()).toBe(total);

  // An ordinary transfer moves the amount and says so.
  expect(ledger.transfer(rule, a, c, 30)).toBe(30);
  expect([ledger.balance(a), ledger.balance(c)]).toEqual([70, 30]);
  // Asking for more than is there takes only what is there.
  expect(ledger.transfer(rule, c, a, 31)).toBe(30);
  expect([ledger.balance(a), ledger.balance(c)]).toEqual([100, 0]);
  // An empty source gives nothing.
  expect(ledger.transfer(rule, c, a, 5)).toBe(0);
  // A destination with room for only 10 more takes 10; the rest stays with the source.
  expect(ledger.transfer(rule, a, b, 25)).toBe(10);
  expect([ledger.balance(a), ledger.balance(b)]).toEqual([90, ACCOUNT_MAX]);
  expect(ledger.transfer(rule, a, b, 1)).toBe(0);
  // A transfer from an account to itself changes nothing, even at the top of the range.
  expect(ledger.transfer(rule, b, b, ACCOUNT_MAX)).toBe(ACCOUNT_MAX);
  expect(ledger.balance(b)).toBe(ACCOUNT_MAX);
  // All or nothing: refused when the source is short or the destination lacks room.
  expect(ledger.transferExact(rule, a, c, 91)).toBe(false);
  expect(ledger.transferExact(rule, a, b, 1)).toBe(false);
  expect([ledger.balance(a), ledger.balance(b), ledger.balance(c)]).toEqual([90, ACCOUNT_MAX, 0]);
  expect(ledger.transferExact(rule, a, c, 90)).toBe(true);
  expect([ledger.balance(a), ledger.balance(c)]).toEqual([0, 90]);
  expect(ledger.transferExact(rule, a, c, 0)).toBe(true);

  // A change of form: motion becomes heat in the same cell. Form totals move, the total does not.
  const motion = account(0, STORE_MOTION);
  expect(ledger.formTotal(FORM_MOTION)).toBe(40);
  expect(ledger.transfer(rule, motion, a, 15)).toBe(15);
  expect(ledger.formTotal(FORM_MOTION)).toBe(25);
  expect(ledger.formTotal(FORM_HEAT)).toBe(total - 25);
  // Latent energy is its own store but is counted under heat.
  const latent = account(0, STORE_LATENT);
  expect(ledger.transfer(rule, a, latent, 15)).toBe(15);
  expect(ledger.storeTotal(STORE_LATENT)).toBe(15);
  expect(ledger.storeTotal(STORE_HEAT)).toBe(total - 25 - 15);
  expect(ledger.formTotal(FORM_HEAT)).toBe(total - 25);
  expect(ledger.total()).toBe(total);
  expect(world.get(HEAT, 0, 0)).toBe(0);
  expect(world.get(MOTION, 0, 0)).toBe(25);
  const check = ledger.check();
  expect(check.ok).toBe(true);
  expect(check.drift).toBe(0);
});

test('apportion: the parts always sum to the whole, by the stated carry rule', () => {
  const out = new Int32Array(64);
  // 10 among three equal weights: the remainder is carried forward and lands as it comes due.
  expect(apportion(10, [1, 1, 1], 3, out)).toBe(10);
  expect(Array.from(out.subarray(0, 3))).toEqual([3, 3, 4]);
  // 100 by 1 : 2 : 1.
  expect(apportion(100, [1, 2, 1], 3, out)).toBe(100);
  expect(Array.from(out.subarray(0, 3))).toEqual([25, 50, 25]);
  // 1 among four: exactly one destination gets it.
  expect(apportion(1, [1, 1, 1, 1], 4, out)).toBe(1);
  expect(Array.from(out.subarray(0, 4))).toEqual([0, 0, 0, 1]);
  // A zero weight receives nothing.
  expect(apportion(7, [0, 5, 0, 5], 4, out)).toBe(7);
  expect(Array.from(out.subarray(0, 4))).toEqual([0, 3, 0, 4]);
  // With no weight at all, nothing is given out.
  expect(apportion(7, [0, 0], 2, out)).toBe(0);
  expect(Array.from(out.subarray(0, 2))).toEqual([0, 0]);
  expect(apportion(ACCOUNT_MAX, [ACCOUNT_MAX], 1, out)).toBe(ACCOUNT_MAX);
  expect(out[0]).toBe(ACCOUNT_MAX);
  expect(apportion(5, [], 0, out)).toBe(0);

  expect(codeOf(() => apportion(-1, [1], 1, out))).toBe('bad-argument');
  expect(codeOf(() => apportion(1.5, [1], 1, out))).toBe('bad-argument');
  expect(codeOf(() => apportion(1, [-1], 1, out))).toBe('bad-argument');
  expect(codeOf(() => apportion(1, [1], 2, out))).toBe('bad-argument');
  expect(codeOf(() => apportion(1, [1, 1], 2, new Int32Array(1)))).toBe('bad-argument');
  expect(codeOf(() => apportion(1, [ACCOUNT_MAX, 1], 2, out))).toBe('out-of-range');

  const r = new Rand(0xa9907);
  const weights = new Int32Array(64);
  const N = 2_000_000;
  let withRemainder = 0;
  for (let k = 0; k < N; k++) {
    const count = 1 + r.below(r.below(4) === 0 ? 64 : 9);
    const cap = Math.floor(ACCOUNT_MAX / count);
    const style = r.below(4);
    for (let i = 0; i < count; i++) {
      weights[i] = style === 0 ? r.below(4) : style === 1 ? r.below(cap + 1) : style === 2 ? 1 : r.below(1000);
    }
    const amount = r.below(3) === 0 ? ACCOUNT_MAX - r.below(100) : (r.u32() >>> 1) >>> r.below(31);
    const given = apportion(amount, weights, count, out);
    const want = refApportion(amount, weights, count);
    let sum = 0;
    let weightSum = 0;
    for (let i = 0; i < count; i++) {
      sum += out[i];
      weightSum += weights[i];
      if (out[i] !== want[i] || (weights[i] === 0 && out[i] !== 0)) {
        throw new Error(`apportion(${amount}, [${Array.from(weights.subarray(0, count))}]): part ${i} is ${out[i]}, expected ${want[i]}`);
      }
    }
    if (sum !== given || given !== (weightSum === 0 ? 0 : amount)) {
      throw new Error(`apportion(${amount}, [${Array.from(weights.subarray(0, count))}]): parts sum to ${sum}, returned ${given}`);
    }
    if (weightSum > 0 && Number((BigInt(amount) * BigInt(weights[0])) % BigInt(weightSum)) !== 0) withRemainder++;
  }
  expect(withRemainder).toBeGreaterThan(N / 4);
  console.log(`MEASURED apportion: ${N.toLocaleString('en-US')} random cases match the stated rule, ${withRemainder.toLocaleString('en-US')} of them with a remainder to carry`);
});

test('hand-checked splits: remainders are carried, short sources are reduced', () => {
  const world = new World();
  world.set(HEAT, 5, 5, 10);
  world.set(HEAT, 6, 5, ACCOUNT_MAX - 1);
  const ledger = new Ledger(world, { trace: true });
  const rule = ledger.rule('split-by-hand');
  const src = account(5 * 1024 + 5, STORE_HEAT);
  const full = account(5 * 1024 + 6, STORE_HEAT);
  const d = [account(0, STORE_HEAT), account(1, STORE_PRESSURE), account(2, STORE_MANA)];
  // Asks for 16, holds 10: the 10 is apportioned 3, 3, 4.
  expect(ledger.split(rule, src, 16, d, [1, 1, 1], 3)).toBe(10);
  expect(d.map((a) => ledger.balance(a))).toEqual([3, 3, 4]);
  expect(ledger.balance(src)).toBe(0);
  expect(ledger.trace()).toEqual([
    { rule: 'split-by-hand', from: src, to: d[0], amount: 3 },
    { rule: 'split-by-hand', from: src, to: d[1], amount: 3 },
    { rule: 'split-by-hand', from: src, to: d[2], amount: 4 },
  ]);
  // A destination with room for 1 takes 1; what it cannot take stays with the source.
  expect(ledger.split(rule, d[2], 4, [full, d[0]], [1, 1], 2)).toBe(3);
  expect([ledger.balance(d[2]), ledger.balance(full), ledger.balance(d[0])]).toEqual([1, ACCOUNT_MAX, 5]);
  // No weight, no movement.
  expect(ledger.split(rule, d[0], 5, [d[1]], [0], 1)).toBe(0);
  expect(ledger.split(rule, d[0], 5, [], [], 0)).toBe(0);
  expect(ledger.total()).toBe(ACCOUNT_MAX - 1 + 10);
  expect(ledger.check().ok).toBe(true);
});

test('bad requests are refused and change nothing', () => {
  const world = filledWorld(3, 1000);
  const ledger = new Ledger(world, { trace: true });
  const rule = ledger.rule('ok');
  const a = account(10, STORE_HEAT);
  const b = account(11, STORE_HEAT);
  const before = [ledger.balance(a), ledger.balance(b), ledger.total()];
  const BAD: [what: string, code: string, call: () => unknown][] = [
    ['transfer: unknown rule', 'bad-argument', () => ledger.transfer(99, a, b, 1)],
    ['transfer: negative rule', 'bad-argument', () => ledger.transfer(-1, a, b, 1)],
    ['transfer: source outside', 'bad-argument', () => ledger.transfer(rule, ACCOUNT_COUNT, b, 1)],
    ['transfer: destination outside', 'bad-argument', () => ledger.transfer(rule, a, -1, 1)],
    ['transfer: negative amount', 'bad-argument', () => ledger.transfer(rule, a, b, -1)],
    ['transfer: fractional amount', 'bad-argument', () => ledger.transfer(rule, a, b, 1.5)],
    ['transfer: amount too large', 'bad-argument', () => ledger.transfer(rule, a, b, ACCOUNT_MAX + 1)],
    ['transfer: not a number', 'bad-argument', () => ledger.transfer(rule, a, b, Number.NaN)],
    ['transferExact: unknown rule', 'bad-argument', () => ledger.transferExact(99, a, b, 1)],
    ['transferExact: source outside', 'bad-argument', () => ledger.transferExact(rule, -1, b, 1)],
    ['transferExact: destination outside', 'bad-argument', () => ledger.transferExact(rule, a, ACCOUNT_COUNT, 1)],
    ['transferExact: negative amount', 'bad-argument', () => ledger.transferExact(rule, a, b, -5)],
    ['split: unknown rule', 'bad-argument', () => ledger.split(99, a, 5, [b], [1], 1)],
    ['split: source outside', 'bad-argument', () => ledger.split(rule, -1, 5, [b], [1], 1)],
    ['split: negative amount', 'bad-argument', () => ledger.split(rule, a, -5, [b], [1], 1)],
    ['split: destination outside', 'bad-argument', () => ledger.split(rule, a, 5, [b, ACCOUNT_COUNT], [1, 1], 2)],
    ['split: negative weight', 'bad-argument', () => ledger.split(rule, a, 5, [b, b], [1, -1], 2)],
    ['split: fractional weight', 'bad-argument', () => ledger.split(rule, a, 5, [b], [0.5], 1)],
    ['split: more destinations than listed', 'bad-argument', () => ledger.split(rule, a, 5, [b], [1], 2)],
    ['split: negative count', 'bad-argument', () => ledger.split(rule, a, 5, [b], [1], -1)],
    ['split: weights too large together', 'out-of-range', () => ledger.split(rule, a, 5, [b, b], [ACCOUNT_MAX, 1], 2)],
    ['rule: empty name', 'bad-argument', () => ledger.rule('')],
    ['ruleName: unknown rule', 'bad-argument', () => ledger.ruleName(99)],
    ['transfers: unknown rule', 'bad-argument', () => ledger.transfers(99)],
  ];
  for (const [what, code, call] of BAD) {
    expect(codeOf(call), what).toBe(code);
    expect([ledger.balance(a), ledger.balance(b), ledger.total()], what).toEqual(before);
  }
  // Every operation that takes a request is in the table.
  const refusing = [...new Set(BAD.map(([what]) => what.split(':')[0]))].sort();
  expect(refusing).toEqual(['rule', 'ruleName', 'split', 'transfer', 'transferExact', 'transfers']);
  expect(ledger.trace()).toEqual([]);
  expect(ledger.check().ok).toBe(true);
});

test('rules: every transfer names a registered rule, and transfers are counted per rule', () => {
  const ledger = new Ledger(filledWorld(4, 1000));
  expect(ledger.ruleCount()).toBe(0);
  const heat = ledger.rule('conduction');
  const wind = ledger.rule('wind');
  expect([heat, wind]).toEqual([0, 1]);
  expect(ledger.rule('conduction')).toBe(heat);
  expect(ledger.ruleCount()).toBe(2);
  expect(ledger.ruleName(wind)).toBe('wind');
  const a = account(100, STORE_HEAT);
  const b = account(101, STORE_HEAT);
  const empty = account(102, STORE_LATENT);
  ledger.transfer(heat, a, b, 1);
  ledger.transfer(heat, b, a, 1);
  ledger.transfer(wind, a, b, 1);
  // Transfers that move nothing are not counted.
  ledger.transfer(wind, empty, a, 5);
  ledger.transfer(wind, a, b, 0);
  expect(ledger.transferExact(wind, empty, a, 5)).toBe(false);
  ledger.split(wind, a, 4, [b, empty, b], [1, 1, 0], 3);
  expect(ledger.transfers(heat)).toBe(2);
  expect(ledger.transfers(wind)).toBe(3);
  for (let i = 2; i < RULE_LIMIT; i++) ledger.rule(`rule-${i}`);
  expect(ledger.ruleCount()).toBe(RULE_LIMIT);
  expect(codeOf(() => ledger.rule('one-too-many'))).toBe('too-many-rules');
  expect(ledger.rule('rule-200')).toBe(200);
});

const totals: Tally[] = [];

for (let index = 0; index < SCENARIOS.length; index++) {
  const sc = SCENARIOS[index];
  test(`random transfers and splits, ${OPS_PER_SCENARIO.toLocaleString('en-US')} of them: ${sc.name}`, () => {
    test.setTimeout(1_800_000);
    const { tally } = runScenario(index, OPS_PER_SCENARIO, CHECK_EVERY);
    expect(tally.transfers + tally.exact + tally.splits).toBe(OPS_PER_SCENARIO);
    // Overdraws were really attempted, and each was cut down or refused (the reference agreed).
    expect(tally.reducedAtSource + tally.refused + tally.splitsCutDown).toBeGreaterThan(OPS_PER_SCENARIO / 100);
    expect(tally.checks).toBe(OPS_PER_SCENARIO / CHECK_EVERY + 1);
    totals.push(tally);
    console.log(`MEASURED ${sc.name} (${sc.trace ? 'test mode' : 'plain'}): ${JSON.stringify(tally)}`);
  });
}

test('the scenarios together make one hundred million operations', () => {
  expect(SCENARIOS.length * OPS_PER_SCENARIO).toBe(100_000_000);
  expect(SCENARIOS.filter((s) => s.trace).length).toBe(5);
  for (const kind of ['fill', 'amounts'] as const) {
    expect(new Set(SCENARIOS.map((s) => s[kind])).size, kind).toBe(3);
  }
});

test('test mode log: every transfer is recorded with its rule, source, destination and amount', () => {
  const world = filledWorld(8, 5000);
  const ledger = new Ledger(world, { trace: true });
  expect(ledger.traced()).toBe(true);
  const plain = new Ledger(filledWorld(8, 5000));
  expect(codeOf(() => plain.trace())).toBe('no-trace');
  expect(codeOf(() => plain.audit())).toBe('no-trace');

  const ref = new RefLedger();
  for (let a = 0; a < ACCOUNT_COUNT; a++) ref.bal[a] = ledger.balance(a);
  const names = ['log-a', 'log-b', 'log-c'];
  const rules = names.map((n) => ledger.rule(n));
  const r = new Rand(77);
  const expected: { rule: string; from: number; to: number; amount: number }[] = [];
  const N = 300_000;
  for (let k = 0; k < N; k++) {
    const which = r.below(3);
    const from = r.below(ACCOUNT_COUNT);
    const amount = r.below(4) === 0 ? 0 : r.below(8000);
    ref.moves = [];
    if (r.below(3) === 0) {
      const count = 1 + r.below(6);
      const tos = Array.from({ length: count }, () => r.below(ACCOUNT_COUNT));
      const weights = Array.from({ length: count }, () => r.below(5));
      ledger.split(rules[which], from, amount, tos, weights, count);
      ref.split(from, amount, tos, weights, count);
    } else if (r.below(2) === 0) {
      const to = r.below(ACCOUNT_COUNT);
      ledger.transferExact(rules[which], from, to, amount);
      ref.transferExact(from, to, amount);
    } else {
      const to = r.below(ACCOUNT_COUNT);
      ledger.transfer(rules[which], from, to, amount);
      ref.transfer(from, to, amount);
    }
    for (const [f, t, m] of ref.moves) expected.push({ rule: names[which], from: f, to: t, amount: m });
  }
  const log = ledger.trace();
  expect(log.length).toBe(expected.length);
  expect(log.length).toBeGreaterThan(N / 2);
  let firstDifference = -1;
  for (let i = 0; i < log.length && firstDifference < 0; i++) {
    const g = log[i];
    const w = expected[i];
    if (g.rule !== w.rule || g.from !== w.from || g.to !== w.to || g.amount !== w.amount) firstDifference = i;
  }
  expect(firstDifference).toBe(-1);
  // Replaying the log on the opening balances gives the balances now: nothing moved off the record.
  const replay = new Int32Array(ACCOUNT_COUNT);
  const opening = new Ledger(filledWorld(8, 5000));
  for (let a = 0; a < ACCOUNT_COUNT; a++) replay[a] = opening.balance(a);
  for (const e of log) {
    replay[e.from] -= e.amount;
    replay[e.to] += e.amount;
  }
  let off = 0;
  for (let a = 0; a < ACCOUNT_COUNT; a++) if (replay[a] !== ledger.balance(a)) off++;
  expect(off).toBe(0);
  // A clean check closes the books: the log starts again from there.
  expect(ledger.check().ok).toBe(true);
  expect(ledger.trace()).toEqual([]);
  console.log(`MEASURED test mode log: ${log.length.toLocaleString('en-US')} transfers recorded from ${N.toLocaleString('en-US')} operations, all matching`);
});

// ---- planted leaks ----

const BLOCK = [0, 1, 16, 17];
const LEAK_RULES = ['spread-heat', 'spread-pressure', 'friction', 'melt', 'seep'];

/** One rule's pass over a block of four chunks. `plant` is called half way through the pass. */
function rulePass(ledger: Ledger, which: number, plant: (() => void) | null): void {
  const rule = ledger.rule(LEAK_RULES[which]);
  for (let b = 0; b < BLOCK.length; b++) {
    if (b === 2 && plant !== null) plant();
    const chunk = BLOCK[b];
    for (let local = 0; local < 4096; local++) {
      const cell = cellOfChunkLocal(chunk, local);
      if (which < 2) {
        if ((local & 63) === 63) continue;
        const store = which === 0 ? STORE_HEAT : STORE_PRESSURE;
        const here = account(cell, store);
        const d = (ledger.balance(here) - ledger.balance(here + 1)) >> 3;
        if (d > 0) ledger.transfer(rule, here, here + 1, d);
        else if (d < 0) ledger.transfer(rule, here + 1, here, -d);
      } else if (which === 2) {
        const motion = account(cell, STORE_MOTION);
        ledger.transfer(rule, motion, account(cell, STORE_HEAT), ledger.balance(motion) >> 4);
      } else if (which === 3) {
        const heat = account(cell, STORE_HEAT);
        ledger.transfer(rule, heat, account(cell, STORE_LATENT), ledger.balance(heat) >> 5);
      } else {
        const mana = account(cell, STORE_MANA);
        ledger.split(rule, mana, ledger.balance(mana) >> 6, [account(cell, STORE_HEAT), account(cell, STORE_PRESSURE)], [3, 1], 2);
      }
    }
  }
}

/** Changes an account behind the ledger's back: the planted leak. */
function tamper(ledger: Ledger, a: number, delta: number): void {
  const cell = accountCell(a);
  ledger.view(accountStore(a), chunkOf(cell))[localOf(cell)] += delta;
}

function leakWorld(): Ledger {
  const ledger = new Ledger(filledWorld(21, 1 << 16), { trace: true });
  // Give the latent store something to lose before any leak is planted.
  rulePass(ledger, 3, null);
  expect(ledger.check().ok).toBe(true);
  return ledger;
}

test('planted leaks: checking after each rule names the exact rule, cell, store and amount', () => {
  test.setTimeout(600_000);
  const ledger = leakWorld();
  const r = new Rand(0x1eac);
  const DELTAS = [1, -1, 977];
  let located = 0;
  const problems: string[] = [];
  for (let leaky = 0; leaky < LEAK_RULES.length; leaky++) {
    for (let store = 0; store < STORE_COUNT; store++) {
      for (const delta of DELTAS) {
        // The leak may be anywhere in the world, not only where the rule works.
        let cell = r.below(2) === 0 ? cellOfChunkLocal(BLOCK[r.below(4)], r.below(4096)) : r.below(CELL_COUNT);
        if (store === STORE_LATENT) cell = cellOfChunkLocal(BLOCK[r.below(4)], r.below(4096));
        const target = account(cell, store);
        const label = `${LEAK_RULES[leaky]} leaks ${delta} at cell ${cell} ${STORES[store]}`;
        for (let which = 0; which < LEAK_RULES.length; which++) {
          rulePass(ledger, which, which === leaky ? () => tamper(ledger, target, delta) : null);
          const check = ledger.check();
          if (which !== leaky) {
            if (!check.ok) problems.push(`${label}: clean rule ${LEAK_RULES[which]} was blamed`);
            continue;
          }
          const actual = ledger.balance(target);
          const want: Partial<Check> = {
            ok: false,
            drift: delta,
            rules: [LEAK_RULES[leaky]],
            leakCount: 1,
            leaks: [{ account: target, cell, store, expected: actual - delta, actual, suspects: [LEAK_RULES[leaky]] }],
          };
          const got = { ok: check.ok, drift: check.drift, rules: check.rules, leakCount: check.leakCount, leaks: check.leaks };
          if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${label}: reported ${JSON.stringify(got)}`);
          else located++;
          if (check.stores[store] !== delta || check.forms[STORE_FORM[store]] !== delta) problems.push(`${label}: wrong store drift`);
          // The same answer every time it is asked.
          if (JSON.stringify(ledger.check().leaks) !== JSON.stringify(want.leaks)) problems.push(`${label}: second check differs`);
          tamper(ledger, target, -delta);
          if (!ledger.check().ok) problems.push(`${label}: still failing after the leak was undone`);
        }
      }
    }
  }
  expect(problems).toEqual([]);
  expect(located).toBe(LEAK_RULES.length * STORE_COUNT * DELTAS.length);
  console.log(`MEASURED planted leaks: ${located} of ${located} located to the exact rule, cell, store and amount`);
});

test('planted leaks: one check at the end of a step still finds every leaking account', () => {
  test.setTimeout(300_000);
  const ledger = leakWorld();
  const r = new Rand(0xbead);
  for (let round = 0; round < 10; round++) {
    const leaks = new Map<number, number>();
    const planted: [rule: number, a: number, delta: number][] = [];
    for (let i = 0; i < 1 + (round % 3); i++) {
      const a = account(cellOfChunkLocal(BLOCK[r.below(4)], r.below(4096)), r.below(STORE_COUNT));
      if (leaks.has(a)) continue;
      const delta = 1 + r.below(50);
      leaks.set(a, delta);
      planted.push([r.below(LEAK_RULES.length), a, delta]);
    }
    for (let which = 0; which < LEAK_RULES.length; which++) {
      const mine = planted.filter(([rule]) => rule === which);
      rulePass(ledger, which, mine.length === 0 ? null : () => mine.forEach(([, a, delta]) => tamper(ledger, a, delta)));
    }
    const log = ledger.trace();
    const check = ledger.check();
    expect(check.ok).toBe(false);
    expect(check.rules).toEqual(LEAK_RULES);
    expect(check.drift).toBe([...leaks.values()].reduce((x, y) => x + y, 0));
    expect(check.leakCount).toBe(leaks.size);
    expect(check.leaks.map((l) => l.account)).toEqual([...leaks.keys()].sort((x, y) => x - y));
    for (const leak of check.leaks) {
      expect(leak.actual - leak.expected).toBe(leaks.get(leak.account));
      expect(leak.actual).toBe(ledger.balance(leak.account));
      // Suspects are the rules whose transfers touched the account since the last clean check.
      const touched = LEAK_RULES.filter((name) => log.some((e) => e.rule === name && (e.from === leak.account || e.to === leak.account)));
      expect(leak.suspects).toEqual(touched.length > 0 ? touched : LEAK_RULES);
    }
    for (const [a, delta] of leaks) tamper(ledger, a, -delta);
    expect(ledger.check().ok).toBe(true);
  }
});

test('planted leaks: a change that keeps the sum but skips the ledger is found by the audit', () => {
  const ledger = leakWorld();
  const a = account(cellOfChunkLocal(1, 100), STORE_HEAT);
  const b = account(cellOfChunkLocal(200, 7), STORE_HEAT);
  rulePass(ledger, 0, () => {
    tamper(ledger, a, -5);
    tamper(ledger, b, 5);
  });
  // The totals still balance, so the quick check cannot see it. The audit compares every account.
  const audit = ledger.audit();
  expect(audit.ok).toBe(false);
  expect(audit.drift).toBe(0);
  expect(audit.leakCount).toBe(2);
  expect(audit.leaks.map((l) => [l.account, l.actual - l.expected])).toEqual([[a, -5], [b, 5]].sort((x, y) => x[0] - y[0]));
  expect(audit.rules).toEqual(['spread-heat']);
  tamper(ledger, a, 5);
  tamper(ledger, b, -5);
  const clean = ledger.audit();
  expect(clean.ok).toBe(true);
  expect(clean.leaks).toEqual([]);
  expect(ledger.trace()).toEqual([]);
  rulePass(ledger, 1, null);
  expect(ledger.audit().ok).toBe(true);
  expect(ledger.check().ok).toBe(true);
});

test('planted leaks: a flood of leaks is counted in full and listed up to the limit', () => {
  const ledger = leakWorld();
  const many = LEAK_LIMIT + 36;
  rulePass(ledger, 2, () => {
    for (let i = 0; i < many; i++) tamper(ledger, account(i * 1000, STORE_MANA), 2);
  });
  const check = ledger.check();
  expect(check.ok).toBe(false);
  expect(check.drift).toBe(2 * many);
  expect(check.leakCount).toBe(many);
  expect(check.leaks.length).toBe(LEAK_LIMIT);
  expect(check.leaks.map((l) => l.account)).toEqual(Array.from({ length: LEAK_LIMIT }, (_, i) => account(i * 1000, STORE_MANA)));
});

test('planted leaks: without test mode the check still sees the drift, per store and form', () => {
  const ledger = new Ledger(filledWorld(21, 1 << 16));
  rulePass(ledger, 0, null);
  expect(ledger.check().ok).toBe(true);
  tamper(ledger, account(12345, STORE_PRESSURE), -3);
  const check = ledger.check();
  expect(check.ok).toBe(false);
  expect(check.drift).toBe(-3);
  expect(check.stores).toEqual([0, 0, -3, 0, 0]);
  expect(check.forms).toEqual([0, -3, 0, 0]);
  expect(check.leaks).toEqual([]);
  expect(check.rules).toEqual([]);
});

test('the log has a stated size and refuses, rather than drops, a transfer that does not fit', () => {
  test.setTimeout(600_000);
  const world = new World();
  world.set(HEAT, 0, 0, 1000);
  const ledger = new Ledger(world, { trace: true });
  const rule = ledger.rule('fill');
  const a = account(0, STORE_HEAT);
  const b = account(1, STORE_HEAT);
  for (let i = 0; i < LOG_LIMIT / 2; i++) {
    ledger.transfer(rule, a, b, 1);
    ledger.transfer(rule, b, a, 1);
  }
  expect(codeOf(() => ledger.transfer(rule, a, b, 1))).toBe('log-full');
  expect([ledger.balance(a), ledger.balance(b)]).toEqual([1000, 0]);
  expect(ledger.check().ok).toBe(true);
  // The clean check emptied the log; transfers are accepted again.
  expect(ledger.transfer(rule, a, b, 1)).toBe(1);
});

// ---- cost of checking ----

/**
 * A stand-in for one world step until the real rules exist (steps 4 to 9): every one of the
 * four energy fields spreads once across the whole world, each cell passing an eighth of its
 * difference to its east and south neighbours through the ledger.
 */
function standInStep(ledger: Ledger, rules: number[]): void {
  for (let s = 0; s < ENERGY_STORES.length; s++) {
    const store = ENERGY_STORES[s];
    const rule = rules[s];
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const view = ledger.view(store, chunk);
      const first = account(cellOfChunkLocal(chunk, 0), store);
      const south = chunk < CHUNK_COUNT - 16 ? ledger.view(store, chunk + 16) : null;
      const east = (chunk & 15) < 15 ? ledger.view(store, chunk + 1) : null;
      for (let ly = 0; ly < 64; ly++) {
        const row = ly << 6;
        const here0 = first + (ly << 10);
        for (let lx = 0; lx < 64; lx++) {
          const i = row | lx;
          const here = here0 + lx;
          if (lx < 63 || east !== null) {
            const d = (view[i] - (lx < 63 ? view[i + 1] : (east as Int32Array)[row])) >> 3;
            if (d > 0) ledger.transfer(rule, here, here + 1, d);
            else if (d < 0) ledger.transfer(rule, here + 1, here, 0 - d);
          }
          if (ly < 63 || south !== null) {
            const d = (view[i] - (ly < 63 ? view[i + 64] : (south as Int32Array)[lx])) >> 3;
            if (d > 0) ledger.transfer(rule, here, here + 1024, d);
            else if (d < 0) ledger.transfer(rule, here + 1024, here, 0 - d);
          }
        }
      }
    }
  }
}

test('ledger checking in test mode costs under 20% of step time', () => {
  test.setTimeout(900_000);
  const pristine = new World();
  generateWorld(pristine, worldSpec('cost-of-checking', {}));
  const STEPS = 6;
  const ROUNDS = 4;
  const plainMs = new Array<number>(STEPS).fill(Infinity);
  const testMs = new Array<number>(STEPS).fill(Infinity);
  const checkMs = new Array<number>(STEPS).fill(Infinity);
  let transfersPerStep = 0;
  for (let round = 0; round < ROUNDS; round++) {
    const worldA = cloneWorld(pristine);
    const worldB = cloneWorld(pristine);
    const plain = new Ledger(worldA);
    const traced = new Ledger(worldB, { trace: true });
    const names = ['stand-in heat', 'stand-in pressure', 'stand-in motion', 'stand-in mana'];
    const rulesA = names.map((n) => plain.rule(n));
    const rulesB = names.map((n) => traced.rule(n));
    for (let k = 0; k < STEPS; k++) {
      let t = performance.now();
      standInStep(plain, rulesA);
      plainMs[k] = Math.min(plainMs[k], performance.now() - t);
      t = performance.now();
      standInStep(traced, rulesB);
      const mid = performance.now();
      const check = traced.check();
      const end = performance.now();
      if (!check.ok) throw new Error(`step ${k}: ${JSON.stringify(check)}`);
      testMs[k] = Math.min(testMs[k], end - t);
      checkMs[k] = Math.min(checkMs[k], end - mid);
    }
    transfersPerStep = rulesA.reduce((n, rule) => n + plain.transfers(rule), 0) / STEPS;
    // Test mode changes what is recorded, never what happens.
    for (const store of ENERGY_STORES) {
      for (let chunk = 0; chunk < CHUNK_COUNT; chunk += 37) {
        expect(Array.from(traced.view(store, chunk))).toEqual(Array.from(plain.view(store, chunk)));
      }
    }
    expect(traced.total()).toBe(plain.total());
  }
  // The first step of each round also pays for the log growing to size; it is left out.
  const sum = (a: number[]) => a.slice(1).reduce((x, y) => x + y, 0);
  const overhead = sum(testMs) / sum(plainMs) - 1;
  const n = STEPS - 1;
  console.log(
    `MEASURED cost of checking (stand-in step, ${Math.round(transfersPerStep).toLocaleString('en-US')} transfers a step, best of ${ROUNDS}): ` +
      `plain ${(sum(plainMs) / n).toFixed(1)} ms a step, test mode ${(sum(testMs) / n).toFixed(1)} ms a step ` +
      `of which the check is ${(sum(checkMs) / n).toFixed(1)} ms; overhead ${(overhead * 100).toFixed(1)}%`,
  );
  expect(overhead).toBeLessThan(0.2);
});

test('every failure once found by random testing still passes', () => {
  for (const c of REGRESSIONS) expect(runCase(c), JSON.stringify(c)).toBeNull();
});

test('the shrinker reduces a failing case to the smallest one that still fails', () => {
  const big: Case = {
    balances: [[account(7, STORE_HEAT), 90000], [account(9, STORE_MANA), 12], [account(3, STORE_LATENT), 400]],
    op: ['split', account(7, STORE_HEAT), 5000, [account(9, STORE_MANA), account(3, STORE_LATENT), account(4, STORE_MOTION)], [3, 9, 2]],
  };
  expect(runCase(big)).toBeNull();
  // A made-up fault: "fails" whenever a split gives 3 or more units to the motion account.
  const motion = account(4, STORE_MOTION);
  const fails = (c: Case) => {
    const parts = refApportion(Math.min(c.op[2], c.balances.find(([a]) => a === c.op[1])?.[1] ?? 0), c.op[4], c.op[3].length);
    return c.op[3].some((to, i) => to === motion && parts[i] >= 3);
  };
  expect(fails(big)).toBe(true);
  const small = shrinkCase(big, fails);
  expect(fails(small)).toBe(true);
  expect(small).toEqual({ balances: [[account(7, STORE_HEAT), 3]], op: ['split', account(7, STORE_HEAT), 3, [motion], [1]] });
});

test('Node and the test browser keep identical books', async ({ page }) => {
  test.setTimeout(900_000);
  const node = ledgerDigest(DIGEST_OPS);
  expect(Object.keys(node)).toEqual(SCENARIOS.map((s) => s.name));
  await page.goto('/');
  const browser = await page.evaluate(
    async ([path, n]) => (await import(/* @vite-ignore */ path as string)).ledgerDigest(n),
    [`/@fs${join(ROOT, 'tests/lib/ledger-ops.ts')}`, DIGEST_OPS] as const,
  );
  expect(browser).toEqual(node);
  console.log(
    `MEASURED Node and browser agree on ${Object.keys(node).length} scenarios, ` +
      `${DIGEST_OPS.toLocaleString('en-US')} operations each: ${Object.values(node).join(' ')}`,
  );
});
