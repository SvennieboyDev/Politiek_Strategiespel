// Het dagrapport: wat er tijdens de doorrekening van een dag is gebeurd.
// Gewone data; de interface maakt er tekst van (later ook de dagkrant).

import type { Action } from './actions';
import type { Budget } from './budget';
import type { SpendingId, TaxId } from './types';

export type RejectionReason = 'unknownCountry' | 'outOfRange';

export type ReportEvent =
  | { type: 'taxChanged'; countryId: string; tax: TaxId; from: number; to: number }
  | {
      type: 'spendingChanged';
      countryId: string;
      category: SpendingId;
      from: number;
      to: number;
    }
  | { type: 'actionRejected'; action: Action; reason: RejectionReason };

/** De begroting van één land over de doorgerekende dag. */
export interface BudgetReport {
  countryId: string;
  /** Begroting in euro per jaar, na de besluiten van die dag. */
  budget: Budget;
  /** Saldo over deze ene speldag (negatief is een tekort). */
  balanceToday: number;
  debtBefore: number;
  debtAfter: number;
}

export interface DayReport {
  /** De dag die is doorgerekend. */
  day: number;
  events: ReportEvent[];
  budgets: BudgetReport[];
}
