// What the ledger keeps books on. Energy has four forms. Each cell holds it in five stores:
// one per form, plus the latent energy locked in the cell's matter (ice, steam, fuel), which is
// counted under heat. An account is one store of one cell.
import { CELL_COUNT, HEAT, MANA, MOTION, PRESSURE } from '../../fields/src/index';
import { LedgerError } from './errors';

export const FORMS = Object.freeze(['heat', 'pressure', 'motion', 'mana'] as const);
export const FORM_COUNT = 4;
export const FORM_HEAT = 0;
export const FORM_PRESSURE = 1;
export const FORM_MOTION = 2;
export const FORM_MANA = 3;

export const STORES = Object.freeze(['heat', 'latent', 'pressure', 'motion', 'mana'] as const);
export const STORE_COUNT = 5;
export const STORE_HEAT = 0;
/** Energy held in matter. It is released or taken up as heat, and is totalled under heat. */
export const STORE_LATENT = 1;
export const STORE_PRESSURE = 2;
export const STORE_MOTION = 3;
export const STORE_MANA = 4;

/** The form each store is totalled under. */
export const STORE_FORM = Object.freeze([FORM_HEAT, FORM_HEAT, FORM_PRESSURE, FORM_MOTION, FORM_MANA]);
/** The value of the world grid each store lives in; -1 for latent, which the ledger keeps itself. */
export const STORE_CHANNEL = Object.freeze([HEAT, -1, PRESSURE, MOTION, MANA]);

/** Accounts are numbered store * 2^20 + cell. */
export const ACCOUNT_COUNT = 5242880;
/** The most one account can hold. */
export const ACCOUNT_MAX = 2147483647;

/** The account of one store of one cell. */
export function account(cell: number, store: number): number {
  if (cell >>> 0 !== cell || cell >= CELL_COUNT || store >>> 0 !== store || store >= STORE_COUNT) {
    throw new LedgerError('bad-argument', 'account');
  }
  return (store << 20) | cell;
}

export function accountCell(a: number): number {
  if (a >>> 0 !== a || a >= ACCOUNT_COUNT) throw new LedgerError('bad-argument', 'accountCell');
  return a & 1048575;
}

export function accountStore(a: number): number {
  if (a >>> 0 !== a || a >= ACCOUNT_COUNT) throw new LedgerError('bad-argument', 'accountStore');
  return a >> 20;
}

/** The form an account is totalled under. */
export function accountForm(a: number): number {
  if (a >>> 0 !== a || a >= ACCOUNT_COUNT) throw new LedgerError('bad-argument', 'accountForm');
  return STORE_FORM[a >> 20];
}
