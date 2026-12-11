// The ledger. Energy changes in one way only: a transfer that names the rule responsible, a
// source account, a destination account and an amount. What leaves the source is exactly what
// reaches the destination, so the total can never change.
//
// The balances of the heat, pressure, motion and mana stores are the world grid's own values;
// the ledger owns the latent store. Totals are kept per store as the transfers happen, and
// check() compares them with a fresh count of every account.
//
// In test mode every transfer is also written to a log, and a copy of every balance is taken
// each time the books are found clean. When a check fails, the copy plus the log say what each
// account should hold, which points at the accounts that are off and the rules that touched
// them.
import { CELL_COUNT, CHUNK_CELLS, CHUNK_COUNT, type World } from '../../fields/src/index';
import {
  ACCOUNT_COUNT, ACCOUNT_MAX, FORM_COUNT, STORE_CHANNEL, STORE_COUNT, STORE_FORM, STORE_LATENT,
} from './accounts';
import { carve, weighTotal } from './apportion';
import { LedgerError } from './errors';

/** The most rules one ledger can register. */
export const RULE_LIMIT = 256;
/** The most leaking accounts one check lists. All of them are counted. */
export const LEAK_LIMIT = 64;
/** The most transfers the test mode log holds between two clean checks. */
export const LOG_LIMIT = 33554432;

const BLOCK_BITS = 20;
const BLOCK_ENTRIES = 1 << BLOCK_BITS;
const BLOCK_COUNT = LOG_LIMIT >> BLOCK_BITS;
/** Numbers in one block of the log, and in a full log: three per entry. */
const BLOCK_SIZE = BLOCK_ENTRIES + BLOCK_ENTRIES + BLOCK_ENTRIES;
const LOG_SIZE = LOG_LIMIT + LOG_LIMIT + LOG_LIMIT;
const VIEW_COUNT = STORE_COUNT << 8;

export interface LedgerOptions {
  /** Test mode: log every transfer so that a failed check can say where the books went wrong. */
  trace?: boolean;
}

export interface TraceEntry {
  rule: string;
  from: number;
  to: number;
  amount: number;
}

/** An account that does not hold what the transfers say it should. */
export interface Leak {
  account: number;
  cell: number;
  store: number;
  /** What the account held at the last clean check, plus and minus every transfer since. */
  expected: number;
  actual: number;
  /**
   * The rules whose transfers touched this account since the last clean check, in the order
   * they first ran; if none did, every rule that ran since then. Checking after each rule
   * leaves exactly one suspect.
   */
  suspects: string[];
}

export interface Check {
  /** True when every count matches the books. */
  ok: boolean;
  /** Units of energy that exist beyond what the books say (negative: units missing). */
  drift: number;
  /** The total the books say exists. */
  total: number;
  /** The drift of each store and of each form. */
  stores: number[];
  forms: number[];
  /** On a failure in test mode: the rules that moved energy since the last clean check. */
  rules: string[];
  /** On a failure in test mode: how many accounts are off, and the first LEAK_LIMIT of them. */
  leakCount: number;
  leaks: Leak[];
}

/** Which of the ledger's 1,280 chunk views holds an account. */
function viewOf(a: number): number {
  return ((a >> 20) << 8) | (((a >> 16) & 15) << 4) | ((a >> 6) & 15);
}

/** Where in its chunk view an account is. */
function localOf(a: number): number {
  return (((a >> 10) & 63) << 6) | (a & 63);
}

export class Ledger {
  private readonly views: Int32Array[] = [];
  private readonly totals: number[] = [];
  private readonly names: string[] = [];
  private readonly ids = new Map<string, number>();
  private readonly counts: number[] = [];
  private parts = new Int32Array(16);
  // Test mode only. The log is a list of blocks of 2^20 entries, three numbers an entry:
  // rule * 2^23 + source, destination, amount. fill counts the numbers in the current block.
  private readonly snapshot: Int32Array | null;
  private readonly blocks: Int32Array[] = [];
  private block: Int32Array;
  private blockIndex = 0;
  private fill = 0;

  /**
   * Opens the books on a world: whatever its cells hold is the opening balance, and nothing is
   * latent yet. From here on the world's energy values must change only through this ledger.
   */
  constructor(world: World, options: LedgerOptions = {}) {
    const latent = new Int32Array(CELL_COUNT);
    for (let store = 0; store < STORE_COUNT; store++) {
      let total = 0;
      for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
        const view =
          store === STORE_LATENT
            ? latent.subarray(chunk << 12, (chunk << 12) + CHUNK_CELLS)
            : world.chunk(STORE_CHANNEL[store], chunk);
        for (let i = 0; i < CHUNK_CELLS; i++) {
          if (view[i] < 0) throw new LedgerError('out-of-range', 'Ledger');
          total += view[i];
        }
        this.views.push(view);
      }
      this.totals.push(total);
    }
    if (options.trace === true) {
      this.snapshot = new Int32Array(ACCOUNT_COUNT);
      this.block = new Int32Array(BLOCK_SIZE);
      this.blocks.push(this.block);
      this.#close();
    } else {
      this.snapshot = null;
      this.block = new Int32Array(0);
    }
  }

  /**
   * Registers a rule (anything that moves energy) under a name and returns its number, which
   * every transfer must quote. Registering the same name again returns the same number.
   */
  rule(name: string): number {
    if (typeof name !== 'string' || name.length === 0) throw new LedgerError('bad-argument', 'rule');
    const known = this.ids.get(name);
    if (known !== undefined) return known;
    const id = this.names.length;
    if (id >= RULE_LIMIT) throw new LedgerError('too-many-rules', 'rule');
    this.names.push(name);
    this.counts.push(0);
    this.ids.set(name, id);
    return id;
  }

  ruleName(rule: number): string {
    if (rule >>> 0 !== rule || rule >= this.names.length) throw new LedgerError('bad-argument', 'ruleName');
    return this.names[rule];
  }

  ruleCount(): number {
    return this.names.length;
  }

  /** How many transfers a rule has made that moved at least one unit. */
  transfers(rule: number): number {
    if (rule >>> 0 !== rule || rule >= this.names.length) throw new LedgerError('bad-argument', 'transfers');
    return this.counts[rule];
  }

  /** Whether this ledger runs in test mode. */
  traced(): boolean {
    return this.snapshot !== null;
  }

  /** What an account holds. */
  balance(a: number): number {
    if (a >>> 0 !== a || a >= ACCOUNT_COUNT) throw new LedgerError('bad-argument', 'balance');
    return this.views[viewOf(a)][localOf(a)];
  }

  /** The recorded total of one store over the whole world. */
  storeTotal(store: number): number {
    if (store >>> 0 !== store || store >= STORE_COUNT) throw new LedgerError('bad-argument', 'storeTotal');
    return this.totals[store];
  }

  /** The recorded total of one form over the whole world. Heat includes latent energy. */
  formTotal(form: number): number {
    if (form >>> 0 !== form || form >= FORM_COUNT) throw new LedgerError('bad-argument', 'formTotal');
    let total = 0;
    for (let store = 0; store < STORE_COUNT; store++) if (STORE_FORM[store] === form) total += this.totals[store];
    return total;
  }

  /** The recorded total of all energy. It is the same number for the life of the ledger. */
  total(): number {
    let total = 0;
    for (let store = 0; store < STORE_COUNT; store++) total += this.totals[store];
    return total;
  }

  /**
   * The 4,096 balances of one store in one chunk, in local order, as a live view. It is for
   * reading. A value written through it has skipped the ledger, and check() will say so.
   */
  view(store: number, chunk: number): Int32Array {
    if (store >>> 0 !== store || store >= STORE_COUNT || chunk >>> 0 !== chunk || chunk >= CHUNK_COUNT) {
      throw new LedgerError('bad-argument', 'view');
    }
    return this.views[(store << 8) | chunk];
  }

  /**
   * Moves up to amount from one account to another and returns how much moved. A transfer
   * cannot take more than the source holds or give more than the destination has room for: it
   * moves what it can, and the rest stays with the source.
   */
  transfer(rule: number, from: number, to: number, amount: number): number {
    if (
      rule >>> 0 !== rule || rule >= this.names.length || from >>> 0 !== from || from >= ACCOUNT_COUNT ||
      to >>> 0 !== to || to >= ACCOUNT_COUNT || (amount | 0) !== amount || amount < 0
    ) {
      throw new LedgerError('bad-argument', 'transfer');
    }
    const source = this.views[viewOf(from)];
    const si = localOf(from);
    const held = source[si];
    let moved = amount < held ? amount : held;
    if (from === to) {
      if (moved <= 0) return 0;
      if (this.snapshot !== null) {
        if (this.fill === BLOCK_SIZE) this.#turn();
        const p = this.fill;
        const block = this.block;
        block[p] = (rule << 23) | from;
        block[p + 1] = to;
        block[p + 2] = moved;
        this.fill = p + 3;
      }
      this.counts[rule] += 1;
      return moved;
    }
    const target = this.views[viewOf(to)];
    const ti = localOf(to);
    const there = target[ti];
    const room = ACCOUNT_MAX - there;
    if (moved > room) moved = room;
    if (moved <= 0) return 0;
    if (this.snapshot !== null) {
      if (this.fill === BLOCK_SIZE) this.#turn();
      const p = this.fill;
      const block = this.block;
      block[p] = (rule << 23) | from;
      block[p + 1] = to;
      block[p + 2] = moved;
      this.fill = p + 3;
    }
    source[si] = held - moved;
    target[ti] = there + moved;
    const a = from >> 20;
    const b = to >> 20;
    if (a !== b) {
      this.totals[a] -= moved;
      this.totals[b] += moved;
    }
    this.counts[rule] += 1;
    return moved;
  }

  /**
   * Moves exactly amount or nothing at all. Returns false, changing nothing, when the source
   * holds less than amount or the destination has no room for all of it.
   */
  transferExact(rule: number, from: number, to: number, amount: number): boolean {
    if (
      rule >>> 0 !== rule || rule >= this.names.length || from >>> 0 !== from || from >= ACCOUNT_COUNT ||
      to >>> 0 !== to || to >= ACCOUNT_COUNT || (amount | 0) !== amount || amount < 0
    ) {
      throw new LedgerError('bad-argument', 'transferExact');
    }
    const source = this.views[viewOf(from)];
    const si = localOf(from);
    const held = source[si];
    if (amount > held) return false;
    if (from === to) {
      if (amount === 0) return true;
      if (this.snapshot !== null) {
        if (this.fill === BLOCK_SIZE) this.#turn();
        const p = this.fill;
        const block = this.block;
        block[p] = (rule << 23) | from;
        block[p + 1] = to;
        block[p + 2] = amount;
        this.fill = p + 3;
      }
      this.counts[rule] += 1;
      return true;
    }
    const target = this.views[viewOf(to)];
    const ti = localOf(to);
    const there = target[ti];
    if (amount > ACCOUNT_MAX - there) return false;
    if (amount === 0) return true;
    if (this.snapshot !== null) {
      if (this.fill === BLOCK_SIZE) this.#turn();
      const p = this.fill;
      const block = this.block;
      block[p] = (rule << 23) | from;
      block[p + 1] = to;
      block[p + 2] = amount;
      this.fill = p + 3;
    }
    source[si] = held - amount;
    target[ti] = there + amount;
    const a = from >> 20;
    const b = to >> 20;
    if (a !== b) {
      this.totals[a] -= amount;
      this.totals[b] += amount;
    }
    this.counts[rule] += 1;
    return true;
  }

  /**
   * Splits up to amount from one account among the first count destinations in tos, in
   * proportion to their weights, and returns how much moved. What the source can give (amount,
   * or its whole balance if that is less) is divided by the fixed rule in apportion.ts, so the
   * parts sum to it exactly; each part is then an ordinary transfer, made in the order given.
   * With every weight 0, nothing moves.
   */
  split(rule: number, from: number, amount: number, tos: ArrayLike<number>, weights: ArrayLike<number>, count: number): number {
    if (
      rule >>> 0 !== rule || rule >= this.names.length || from >>> 0 !== from || from >= ACCOUNT_COUNT ||
      (amount | 0) !== amount || amount < 0 || count >>> 0 !== count || count > tos.length || count > weights.length
    ) {
      throw new LedgerError('bad-argument', 'split');
    }
    for (let i = 0; i < count; i++) {
      const to = tos[i];
      if (to >>> 0 !== to || to >= ACCOUNT_COUNT) throw new LedgerError('bad-argument', 'split');
    }
    const total = weighTotal(weights, count, 'split');
    const held = this.views[viewOf(from)][localOf(from)];
    const take = amount < held ? amount : held;
    if (total === 0 || take <= 0) return 0;
    // The whole split is logged or none of it is.
    if (this.snapshot !== null && this.#logged() + count + count + count > LOG_SIZE) {
      throw new LedgerError('log-full', 'split');
    }
    if (count > this.parts.length) this.parts = new Int32Array(count + count);
    const parts = this.parts;
    carve(take, weights, count, total, parts);
    let moved = 0;
    for (let i = 0; i < count; i++) {
      if (parts[i] > 0) moved += this.transfer(rule, from, tos[i], parts[i]);
    }
    return moved;
  }

  /**
   * Counts every account and compares the count with the recorded totals. This is the check to
   * run after every step. In test mode a clean check also closes the books (the log starts
   * again from here), and a failed check lists the accounts that are off.
   *
   * A change that skipped the ledger but kept every store's sum intact is invisible to a
   * count; audit() finds those.
   */
  check(): Check {
    return this.#examine(false);
  }

  /**
   * Test mode only. Compares every single account with what the last clean check plus the
   * logged transfers say it should hold. Slower than check(), and misses nothing.
   */
  audit(): Check {
    if (this.snapshot === null) throw new LedgerError('no-trace', 'audit');
    return this.#examine(true);
  }

  /** Test mode only. Every transfer since the last clean check, oldest first. */
  trace(): TraceEntry[] {
    if (this.snapshot === null) throw new LedgerError('no-trace', 'trace');
    const out: TraceEntry[] = [];
    for (let b = 0; b <= this.blockIndex; b++) {
      const block = this.blocks[b];
      const n = b < this.blockIndex ? BLOCK_SIZE : this.fill;
      for (let p = 0; p < n; p += 3) {
        out.push({ rule: this.names[block[p] >>> 23], from: block[p] & 8388607, to: block[p + 1], amount: block[p + 2] });
      }
    }
    return out;
  }

  /** Moves the log on to its next block. Throws, before anything has changed, when the log is full. */
  #turn(): void {
    if (this.blockIndex === BLOCK_COUNT - 1) throw new LedgerError('log-full', 'transfer');
    this.blockIndex += 1;
    if (this.blockIndex === this.blocks.length) this.blocks.push(new Int32Array(BLOCK_SIZE));
    this.block = this.blocks[this.blockIndex];
    this.fill = 0;
  }

  /** How many numbers the log holds. */
  #logged(): number {
    let n = this.fill;
    for (let b = 0; b < this.blockIndex; b++) n += BLOCK_SIZE;
    return n;
  }

  /** Closes the books: copies every balance and starts the log again. */
  #close(): void {
    const snapshot = this.snapshot as Int32Array;
    for (let v = 0; v < VIEW_COUNT; v++) snapshot.set(this.views[v], v << 12);
    this.block = this.blocks[0];
    this.blockIndex = 0;
    this.fill = 0;
  }

  #examine(everyAccount: boolean): Check {
    const stores: number[] = [];
    const forms: number[] = [];
    for (let form = 0; form < FORM_COUNT; form++) forms.push(0);
    let drift = 0;
    for (let store = 0; store < STORE_COUNT; store++) {
      let sum = 0;
      const first = store << 8;
      for (let chunk = 0; chunk < CHUNK_COUNT; chunk++) {
        const view = this.views[first + chunk];
        let part = 0;
        // Four running sums of 1,024 values of at most 2^31 - 1 each stay far below 2^53.
        let p1 = 0;
        let p2 = 0;
        let p3 = 0;
        for (let i = 0; i < CHUNK_CELLS; i += 4) {
          part += view[i];
          p1 += view[i + 1];
          p2 += view[i + 2];
          p3 += view[i + 3];
        }
        sum += part + p1 + p2 + p3;
      }
      const off = sum - this.totals[store];
      stores.push(off);
      forms[STORE_FORM[store]] += off;
      drift += off;
    }
    let balanced = true;
    for (let store = 0; store < STORE_COUNT; store++) if (stores[store] !== 0) balanced = false;
    const result: Check = { ok: balanced, drift, total: this.total(), stores, forms, rules: [], leakCount: 0, leaks: [] };
    if (this.snapshot === null) return result;
    if (balanced && !everyAccount) {
      this.#close();
      return result;
    }
    this.#locate(result);
    result.ok = balanced && result.leakCount === 0;
    if (result.ok) {
      result.rules = [];
      this.#close();
    }
    return result;
  }

  /** Replays the log on the last clean copy and lists the accounts that differ from it. */
  #locate(result: Check): void {
    const expected = (this.snapshot as Int32Array).slice();
    const order: number[] = [];
    const ran = new Uint8Array(RULE_LIMIT);
    for (let b = 0; b <= this.blockIndex; b++) {
      const block = this.blocks[b];
      const n = b < this.blockIndex ? BLOCK_SIZE : this.fill;
      for (let p = 0; p < n; p += 3) {
        const rule = block[p] >>> 23;
        const from = block[p] & 8388607;
        const to = block[p + 1];
        expected[(viewOf(from) << 12) | localOf(from)] -= block[p + 2];
        expected[(viewOf(to) << 12) | localOf(to)] += block[p + 2];
        if (ran[rule] === 0) {
          ran[rule] = 1;
          order.push(rule);
        }
      }
    }
    for (let i = 0; i < order.length; i++) result.rules.push(this.names[order[i]]);

    let off = 0;
    for (let v = 0; v < VIEW_COUNT && off === 0; v++) {
      const view = this.views[v];
      const base = v << 12;
      for (let i = 0; i < CHUNK_CELLS; i++) if (view[i] !== expected[base + i]) off++;
    }
    if (off === 0) return;

    // Something is off: list the accounts in account order.
    const listed: number[] = [];
    const place = new Int8Array(ACCOUNT_COUNT);
    for (let a = 0; a < ACCOUNT_COUNT; a++) {
      const actual = this.views[viewOf(a)][localOf(a)];
      const want = expected[(viewOf(a) << 12) | localOf(a)];
      if (actual === want) continue;
      result.leakCount += 1;
      if (listed.length === LEAK_LIMIT) continue;
      listed.push(a);
      place[a] = listed.length;
      result.leaks.push({ account: a, cell: a & 1048575, store: a >> 20, expected: want, actual, suspects: [] });
    }
    // Which rules touched each listed account.
    const touched: Uint8Array[] = [];
    for (let i = 0; i < listed.length; i++) touched.push(new Uint8Array(RULE_LIMIT));
    for (let b = 0; b <= this.blockIndex; b++) {
      const block = this.blocks[b];
      const n = b < this.blockIndex ? BLOCK_SIZE : this.fill;
      for (let p = 0; p < n; p += 3) {
        const f = place[block[p] & 8388607];
        const t = place[block[p + 1]];
        if (f !== 0) touched[f - 1][block[p] >>> 23] = 1;
        if (t !== 0) touched[t - 1][block[p] >>> 23] = 1;
      }
    }
    for (let i = 0; i < listed.length; i++) {
      const suspects = result.leaks[i].suspects;
      for (let k = 0; k < order.length; k++) if (touched[i][order[k]] !== 0) suspects.push(this.names[order[k]]);
      if (suspects.length === 0) for (let k = 0; k < order.length; k++) suspects.push(this.names[order[k]]);
    }
  }
}
