// Shared by the Node tests and the test browser: a plain reference model of the ledger, a
// generator of random transfers and splits, and a runner that checks the real ledger against
// the reference after every single operation. Test code, so ordinary numbers are fine.
import { CELL_COUNT, CHUNK_COUNT, HEAT, World } from '../../packages/fields/src/index';
import {
  ACCOUNT_COUNT, ACCOUNT_MAX, Ledger, STORE_CHANNEL, STORE_COUNT, STORE_HEAT, STORE_LATENT, account,
  accountCell, accountStore,
} from '../../packages/ledger/src/index';
import { Rand } from './fixed-ops';

const SAFE = 2 ** 53;

/**
 * The stated splitting rule, written the slow obvious way: destination i receives
 * floor(C[i] * amount / W) - floor(C[i-1] * amount / W), where C is the running sum of the
 * weights and W their total. With every weight zero, nothing is given out.
 */
export function refApportion(amount: number, weights: ArrayLike<number>, count: number): number[] {
  let total = 0;
  for (let i = 0; i < count; i++) total += weights[i];
  const parts = new Array<number>(count).fill(0);
  if (total === 0) return parts;
  let running = 0;
  let before = 0;
  for (let i = 0; i < count; i++) {
    running += weights[i];
    let upTo: number;
    if (running * amount < SAFE) {
      const product = running * amount;
      upTo = Math.floor(product / total);
      while (upTo * total > product) upTo--;
      while ((upTo + 1) * total <= product) upTo++;
    } else {
      upTo = Number((BigInt(running) * BigInt(amount)) / BigInt(total));
    }
    parts[i] = upTo - before;
    before = upTo;
  }
  return parts;
}

/** The ledger's rules restated on one flat array: balance of account a is bal[a]. */
export class RefLedger {
  readonly bal = new Int32Array(ACCOUNT_COUNT);
  readonly storeTotals = new Array<number>(STORE_COUNT).fill(0);
  /** Every movement of more than nothing, when recording is on. */
  moves: [from: number, to: number, amount: number][] | null = null;

  private move(from: number, to: number, amount: number): void {
    const a = this.bal[from] - amount;
    if (a < 0) throw new Error('reference: source went negative');
    this.bal[from] = a;
    const b = this.bal[to] + amount;
    if (b > ACCOUNT_MAX) throw new Error('reference: destination overflowed');
    this.bal[to] = b;
    this.storeTotals[accountStore(from)] -= amount;
    this.storeTotals[accountStore(to)] += amount;
    if (amount > 0 && this.moves !== null) this.moves.push([from, to, amount]);
  }

  /** Moves as much of the amount as the source holds and the destination has room for. */
  transfer(from: number, to: number, amount: number): number {
    let moved = Math.min(amount, this.bal[from]);
    if (from !== to) moved = Math.min(moved, ACCOUNT_MAX - this.bal[to]);
    this.move(from, to, moved);
    return moved;
  }

  /** Moves the whole amount or nothing. */
  transferExact(from: number, to: number, amount: number): boolean {
    if (amount > this.bal[from]) return false;
    if (from !== to && amount > ACCOUNT_MAX - this.bal[to]) return false;
    this.move(from, to, amount);
    return true;
  }

  /** Apportions what the source can give, then transfers each part in order. */
  split(from: number, amount: number, tos: ArrayLike<number>, weights: ArrayLike<number>, count: number): number {
    const parts = refApportion(Math.min(amount, this.bal[from]), weights, count);
    let moved = 0;
    for (let i = 0; i < count; i++) moved += this.transfer(from, tos[i], parts[i]);
    return moved;
  }
}

export interface Scenario {
  name: string;
  /** Whether the ledger runs in test mode (logging every transfer). */
  trace: boolean;
  /** How many cells most operations are drawn from; small, so accounts collide often. */
  cells: number;
  /** Percent of accounts drawn from anywhere in the world instead. */
  wide: number;
  fill: 'mixed' | 'full' | 'empty';
  amounts: 'mixed' | 'tiny' | 'huge';
  /** Percent of operations that are plain transfers, all-or-nothing transfers and splits. */
  mix: readonly [number, number, number];
  /** Most destinations a split may have. */
  parts: number;
  /** Percent of operations that stay inside one cell (a change of form). */
  local: number;
}

export const SCENARIOS: readonly Scenario[] = [
  { name: 'balanced mix', trace: true, cells: 48, wide: 10, fill: 'mixed', amounts: 'mixed', mix: [50, 20, 30], parts: 8, local: 20 },
  { name: 'tiny amounts', trace: false, cells: 32, wide: 5, fill: 'mixed', amounts: 'tiny', mix: [50, 20, 30], parts: 8, local: 20 },
  { name: 'huge amounts', trace: true, cells: 32, wide: 5, fill: 'mixed', amounts: 'huge', mix: [50, 20, 30], parts: 8, local: 20 },
  { name: 'many destinations', trace: false, cells: 96, wide: 10, fill: 'mixed', amounts: 'mixed', mix: [10, 10, 80], parts: 64, local: 5 },
  { name: 'accounts nearly full', trace: true, cells: 24, wide: 0, fill: 'full', amounts: 'mixed', mix: [50, 20, 30], parts: 8, local: 20 },
  { name: 'accounts nearly empty', trace: false, cells: 24, wide: 0, fill: 'empty', amounts: 'mixed', mix: [50, 20, 30], parts: 8, local: 20 },
  { name: 'changes of form inside one cell', trace: true, cells: 16, wide: 0, fill: 'mixed', amounts: 'mixed', mix: [60, 20, 20], parts: 5, local: 100 },
  { name: 'all-or-nothing transfers', trace: false, cells: 32, wide: 5, fill: 'mixed', amounts: 'mixed', mix: [10, 80, 10], parts: 8, local: 20 },
  { name: 'the whole world', trace: true, cells: 48, wide: 90, fill: 'mixed', amounts: 'mixed', mix: [50, 20, 30], parts: 8, local: 10 },
  { name: 'two busy cells', trace: false, cells: 2, wide: 0, fill: 'mixed', amounts: 'mixed', mix: [40, 20, 40], parts: 12, local: 50 },
];

/** Cells on chunk corners and world corners, where indexing mistakes would show first. */
const SPECIAL_CELLS = [
  0, 1, 63, 64, 65, 1023, 1024, 1087, 4095, 4096, 65535, 65536, 65599, 65600, 524287, 524288,
  CELL_COUNT - 1025, CELL_COUNT - 1024, CELL_COUNT - 2, CELL_COUNT - 1,
];

function startingBalance(r: Rand, fill: Scenario['fill']): number {
  const pick = r.below(8);
  if (fill === 'full') return pick < 6 ? ACCOUNT_MAX - r.below(4) : r.below(1 << 20);
  if (fill === 'empty') return pick < 6 ? r.below(4) : r.below(1 << 10);
  if (pick === 0) return 0;
  if (pick === 1) return ACCOUNT_MAX - r.below(3);
  if (pick === 2) return r.below(16);
  if (pick === 3) return (r.u32() >>> 1) >>> r.below(31);
  return r.below(1 << 20);
}

function drawAmount(r: Rand, kind: Scenario['amounts'], held: number): number {
  if (kind === 'tiny') return r.below(9);
  if (kind === 'huge') return r.below(4) === 0 ? ACCOUNT_MAX - r.below(3) : (r.u32() >>> 1) | 0x40000000;
  switch (r.below(8)) {
    case 0:
      return r.below(17);
    case 1:
      return Math.min(ACCOUNT_MAX, Math.max(0, held + r.below(3) - 1));
    case 2:
      return ACCOUNT_MAX - r.below(3);
    case 3:
      return (r.u32() >>> 1) >>> r.below(31);
    case 4:
      return held >>> r.below(4);
    default:
      return r.below(1 << 16);
  }
}

function drawWeights(r: Rand, weights: Int32Array, count: number): void {
  const style = r.below(6);
  const cap = Math.floor(ACCOUNT_MAX / count);
  for (let i = 0; i < count; i++) {
    let w: number;
    if (style === 0) w = 1;
    else if (style === 1) w = r.below(4);
    else if (style === 2) w = r.below(cap + 1);
    else if (style === 3) w = r.below(2) === 0 ? 0 : r.below(1000);
    else if (style === 4) w = i === 0 ? cap : r.below(3);
    else w = r.below(65537);
    weights[i] = w;
  }
  // Now and then every weight is zero: nothing may move.
  if (r.below(50) === 0) weights.fill(0, 0, count);
}

export interface Tally {
  transfers: number;
  exact: number;
  splits: number;
  parts: number;
  /** Plain transfers that asked for more than the source held and were cut down. */
  reducedAtSource: number;
  /** Plain transfers cut down because the destination had no room for it all. */
  reducedAtDestination: number;
  /** All-or-nothing transfers that asked for too much and moved nothing. */
  refused: number;
  /** Splits that asked for more than the source held. */
  splitsCutDown: number;
  unitsMoved: number;
  checks: number;
}

export interface ScenarioResult {
  tally: Tally;
  digest: string;
}

/** One operation with the balances it met: enough to show a failure with nothing else around it. */
export interface Case {
  balances: [account: number, value: number][];
  op: [kind: 'transfer' | 'exact' | 'split', from: number, amount: number, tos: number[], weights: number[]];
}

function world0(): World {
  return new World();
}

function setAccount(world: World, a: number, value: number): void {
  const cell = accountCell(a);
  world.set(STORE_CHANNEL[accountStore(a)], cell & 1023, cell >> 10, value);
}

/**
 * Runs one case on a fresh world and ledger. Returns null when the ledger agrees with the
 * reference, otherwise what differed.
 */
export function runCase(c: Case): string | null {
  const [kind, from, amount, tos, weights] = c.op;
  const world = world0();
  const used = new Set<number>([accountCell(from), ...tos.map(accountCell), ...c.balances.map(([a]) => accountCell(a))]);
  const latent: [account: number, donor: number, value: number][] = [];
  let donor = CELL_COUNT - 1;
  for (const [a, v] of c.balances) {
    if (accountStore(a) !== STORE_LATENT) {
      setAccount(world, a, v);
      continue;
    }
    while (used.has(donor)) donor--;
    world.set(HEAT, donor & 1023, donor >> 10, v);
    latent.push([a, account(donor, STORE_HEAT), v]);
    donor--;
  }
  const ledger = new Ledger(world, { trace: true });
  const setup = ledger.rule('setup');
  for (const [a, d, v] of latent) ledger.transfer(setup, d, a, v);
  const ref = new RefLedger();
  for (const [a, v] of c.balances) ref.bal[a] = v;
  const rule = ledger.rule('case');
  let got: number | boolean;
  let want: number | boolean;
  if (kind === 'transfer') {
    got = ledger.transfer(rule, from, tos[0], amount);
    want = ref.transfer(from, tos[0], amount);
  } else if (kind === 'exact') {
    got = ledger.transferExact(rule, from, tos[0], amount);
    want = ref.transferExact(from, tos[0], amount);
  } else {
    got = ledger.split(rule, from, amount, tos, weights, tos.length);
    want = ref.split(from, amount, tos, weights, tos.length);
  }
  if (got !== want) return `returned ${got}, expected ${want}`;
  for (const a of [from, ...tos, ...c.balances.map(([b]) => b)]) {
    if (ledger.balance(a) !== ref.bal[a]) return `account ${a} holds ${ledger.balance(a)}, expected ${ref.bal[a]}`;
  }
  const check = ledger.check();
  if (!check.ok) return `books do not balance: drift ${check.drift}`;
  return null;
}

/** Shrinks a failing case while it still fails: fewer destinations, then smaller numbers. */
export function shrinkCase(c: Case, fails: (c: Case) => boolean = (x) => runCase(x) !== null): Case {
  let best: Case = JSON.parse(JSON.stringify(c));
  const smaller = (v: number) => [0, 1, Math.trunc(v / 2), v - 1].filter((x) => x >= 0 && x < v);
  for (let progress = true; progress; ) {
    progress = false;
    const tries: Case[] = [];
    const [kind, from, amount, tos, weights] = best.op;
    if (kind === 'split') {
      for (let i = 0; i < tos.length && tos.length > 1; i++) {
        tries.push({ balances: best.balances, op: [kind, from, amount, tos.filter((_, j) => j !== i), weights.filter((_, j) => j !== i)] });
      }
    }
    for (let i = 0; i < best.balances.length; i++) {
      tries.push({ balances: best.balances.filter((_, j) => j !== i), op: best.op });
      for (const v of smaller(best.balances[i][1])) {
        tries.push({ balances: best.balances.map((b, j) => (j === i ? [b[0], v] : b)), op: best.op });
      }
    }
    for (const v of smaller(amount)) tries.push({ balances: best.balances, op: [kind, from, v, tos, weights] });
    for (let i = 0; i < weights.length; i++) {
      for (const v of smaller(weights[i])) {
        tries.push({ balances: best.balances, op: [kind, from, amount, tos, weights.map((w, j) => (j === i ? v : w))] });
      }
    }
    for (const t of tries) {
      if (fails(t)) {
        best = JSON.parse(JSON.stringify(t));
        progress = true;
        break;
      }
    }
  }
  return best;
}

function fold(h: number, v: number): number {
  return Math.imul(h ^ (v | 0), 0x01000193);
}

/**
 * Runs `ops` random operations of one scenario on a fresh world, comparing the ledger with the
 * reference after every operation and running the ledger's own check every `checkEvery`
 * operations. Throws, with the smallest case that shows the failure, on any difference.
 */
export function runScenario(index: number, ops: number, checkEvery: number): ScenarioResult {
  const sc = SCENARIOS[index];
  const r = new Rand(0x1ed6e500 + index);
  const world = world0();
  const ref = new RefLedger();

  const pool: number[] = [];
  for (let i = 0; i < sc.cells; i++) {
    pool.push(i < SPECIAL_CELLS.length && i % 2 === 0 ? SPECIAL_CELLS[i] : r.below(CELL_COUNT));
  }
  const funded = [...pool];
  for (let i = 0; i < 2000; i++) funded.push(r.below(CELL_COUNT));
  for (const cell of funded) {
    for (let store = 0; store < STORE_COUNT; store++) {
      if (store === STORE_LATENT) continue;
      const a = account(cell, store);
      ref.bal[a] = startingBalance(r, sc.fill);
      setAccount(world, a, ref.bal[a]);
    }
  }
  for (let a = 0; a < ACCOUNT_COUNT; a++) ref.storeTotals[accountStore(a)] += ref.bal[a];

  const ledger = new Ledger(world, { trace: sc.trace });
  const opening = ledger.total();
  if (opening !== ref.storeTotals.reduce((x, y) => x + y, 0)) throw new Error(`${sc.name}: opening total differs`);
  const rules = [ledger.rule('fuzz-transfer'), ledger.rule('fuzz-exact'), ledger.rule('fuzz-split')];
  const moved = [0, 0, 0];

  const tally: Tally = {
    transfers: 0, exact: 0, splits: 0, parts: 0, reducedAtSource: 0, reducedAtDestination: 0, refused: 0,
    splitsCutDown: 0, unitsMoved: 0, checks: 0,
  };
  const tos = new Int32Array(64);
  const weights = new Int32Array(64);
  const before = new Int32Array(65);
  let h = 0x811c9dc5;

  const drawAccount = (): number =>
    r.below(100) < sc.wide ? r.below(ACCOUNT_COUNT) : account(pool[r.below(pool.length)], r.below(STORE_COUNT));

  const fail = (k: number, kind: Case['op'][0], from: number, amount: number, count: number, what: string): never => {
    const balances: [number, number][] = [[from, before[0]]];
    for (let i = 0; i < count; i++) {
      if (!balances.some(([a]) => a === tos[i])) balances.push([tos[i], before[i + 1]]);
    }
    const c: Case = { balances, op: [kind, from, amount, Array.from(tos.subarray(0, count)), Array.from(weights.subarray(0, count))] };
    const alone = runCase(c);
    const tail =
      alone === null
        ? `it does not fail on its own; it needs the ${k} operations before it (scenario ${index}, seed fixed)`
        : `smallest failing case: ${JSON.stringify(shrinkCase(c))}`;
    throw new Error(`${sc.name}, operation ${k}: ${what}\ncase: ${JSON.stringify(c)}\n${tail}`);
  };

  const fullCheck = (k: number): void => {
    const c = ledger.check();
    tally.checks++;
    if (!c.ok || c.drift !== 0) throw new Error(`${sc.name}, after ${k} operations: the books do not balance: ${JSON.stringify(c)}`);
    if (ledger.total() !== opening) throw new Error(`${sc.name}, after ${k} operations: total changed`);
    for (let s = 0; s < STORE_COUNT; s++) {
      if (ledger.storeTotal(s) !== ref.storeTotals[s]) throw new Error(`${sc.name}, after ${k} operations: store ${s} total differs`);
    }
  };

  for (let k = 0; k < ops; k++) {
    const from = drawAccount();
    const local = r.below(100) < sc.local;
    const cell = accountCell(from);
    const other = (): number => (local ? account(cell, r.below(STORE_COUNT)) : r.below(10) === 0 ? from : drawAccount());
    const amount = drawAmount(r, sc.amounts, ref.bal[from]);
    const kindRoll = r.below(100);
    before[0] = ref.bal[from];
    if (kindRoll < sc.mix[0] + sc.mix[1]) {
      const to = other();
      tos[0] = to;
      weights[0] = 1;
      before[1] = ref.bal[to];
      if (kindRoll < sc.mix[0]) {
        const got = ledger.transfer(rules[0], from, to, amount);
        const want = ref.transfer(from, to, amount);
        if (got !== want) fail(k, 'transfer', from, amount, 1, `moved ${got}, expected ${want}`);
        tally.transfers++;
        if (got > 0) moved[0]++;
        if (got < amount) {
          if (amount > before[0]) tally.reducedAtSource++;
          else tally.reducedAtDestination++;
        }
        tally.unitsMoved += got;
        h = fold(h, got);
      } else {
        const got = ledger.transferExact(rules[1], from, to, amount);
        const want = ref.transferExact(from, to, amount);
        if (got !== want) fail(k, 'exact', from, amount, 1, `answered ${got}, expected ${want}`);
        tally.exact++;
        if (got && amount > 0) moved[1]++;
        if (!got) tally.refused++;
        else tally.unitsMoved += amount;
        h = fold(h, got ? 1 : 0);
      }
      if (ledger.balance(from) !== ref.bal[from] || ledger.balance(to) !== ref.bal[to]) {
        fail(k, kindRoll < sc.mix[0] ? 'transfer' : 'exact', from, amount, 1, 'balances differ from the reference');
      }
    } else {
      const count = 1 + r.below(sc.parts);
      for (let i = 0; i < count; i++) {
        tos[i] = other();
        before[i + 1] = ref.bal[tos[i]];
      }
      drawWeights(r, weights, count);
      const recorded = ref.moves;
      ref.moves = [];
      const want = ref.split(from, amount, tos, weights, count);
      moved[2] += ref.moves.length;
      if (recorded !== null) for (const m of ref.moves) recorded.push(m);
      ref.moves = recorded;
      const got = ledger.split(rules[2], from, amount, tos, weights, count);
      if (got !== want) fail(k, 'split', from, amount, count, `moved ${got}, expected ${want}`);
      if (ledger.balance(from) !== ref.bal[from]) fail(k, 'split', from, amount, count, 'source differs from the reference');
      for (let i = 0; i < count; i++) {
        if (ledger.balance(tos[i]) !== ref.bal[tos[i]]) fail(k, 'split', from, amount, count, `destination ${i} differs from the reference`);
      }
      tally.splits++;
      tally.parts += count;
      if (amount > before[0]) tally.splitsCutDown++;
      tally.unitsMoved += got;
      h = fold(h, got);
    }
    if ((k + 1) % checkEvery === 0) fullCheck(k + 1);
  }
  fullCheck(ops);

  // Every account in the world, not only the ones the operations named.
  for (let store = 0; store < STORE_COUNT; store++) {
    for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
      const view = ledger.view(store, chunk);
      const y0 = (chunk >> 4) << 6;
      const x0 = (chunk & 15) << 6;
      for (let i = 0; i < view.length; i++) {
        const a = account(((y0 + (i >> 6)) << 10) | (x0 + (i & 63)), store);
        if (view[i] !== ref.bal[a]) throw new Error(`${sc.name}: at the end account ${a} holds ${view[i]}, expected ${ref.bal[a]}`);
        if (view[i] !== 0) h = fold(fold(h, a), view[i]);
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    if (ledger.transfers(rules[i]) !== moved[i]) {
      throw new Error(`${sc.name}: rule ${i} counted ${ledger.transfers(rules[i])} transfers, expected ${moved[i]}`);
    }
  }
  return { tally, digest: (h >>> 0).toString(16).padStart(8, '0') };
}

/** One digest per scenario, for comparing Node with the test browser. */
export function ledgerDigest(ops: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < SCENARIOS.length; i++) out[SCENARIOS[i].name] = runScenario(i, ops, ops).digest;
  return out;
}
