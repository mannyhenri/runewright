// The energy ledger: every change is a transfer between accounts (step 3).
// Simulation package: fixed-point integers only, no floating point.
export const PACKAGE = '@runewright/ledger';

export { LedgerError, type LedgerErrorCode } from './errors';
export {
  FORMS, FORM_COUNT, FORM_HEAT, FORM_PRESSURE, FORM_MOTION, FORM_MANA, STORES, STORE_COUNT, STORE_HEAT,
  STORE_LATENT, STORE_PRESSURE, STORE_MOTION, STORE_MANA, STORE_FORM, STORE_CHANNEL, ACCOUNT_COUNT, ACCOUNT_MAX,
  account, accountCell, accountStore, accountForm,
} from './accounts';
export { apportion } from './apportion';
export { RULE_LIMIT, LEAK_LIMIT, LOG_LIMIT, Ledger, type Check, type Leak, type LedgerOptions, type TraceEntry } from './ledger';
