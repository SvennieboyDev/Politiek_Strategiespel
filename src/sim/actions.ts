// Elke handeling van een speler of bot is een Action. De interface verzamelt
// acties; alleen simulateDay verwerkt ze en wijzigt de state.

import type { SpendingId, TaxId } from './types';

export interface SetTaxRateAction {
  type: 'setTaxRate';
  countryId: string;
  tax: TaxId;
  value: number;
}

export interface SetSpendingAction {
  type: 'setSpending';
  countryId: string;
  category: SpendingId;
  /** Euro per jaar. */
  value: number;
}

export type Action = SetTaxRateAction | SetSpendingAction;
