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

/** Zet politiek vermogen in de pot van een groot project. */
export interface FundProjectAction {
  type: 'fundProject';
  countryId: string;
  projectId: string;
  amount: number;
}

/** Regels schrappen (bureaucratie omlaag) of extra controles (omhoog). */
export interface ChangeBureaucracyAction {
  type: 'changeBureaucracy';
  countryId: string;
  direction: 'down' | 'up';
}

export type Action =
  | SetTaxRateAction
  | SetSpendingAction
  | FundProjectAction
  | ChangeBureaucracyAction;
