// Every failure that random testing has found in the ledger, reduced to the smallest case that
// showed it: the balances one operation met, and the operation. Each is re-run against the
// reference model on every test run. Add to this list; never remove from it.
import type { Case } from './ledger-ops';

export const REGRESSIONS: Case[] = [];
