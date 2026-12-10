// Elke handeling van een speler of bot is een Action. De interface verzamelt
// acties; alleen simulateDay verwerkt ze en wijzigt de state.

import type { LawId, SpendingId, TaxId } from './types';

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

/** Zet een wet op een andere optie (index in src/data/laws.ts). */
export interface SetLawAction {
  type: 'setLaw';
  countryId: string;
  law: LawId;
  value: number;
}

/** Investeer in de relatie met een ander land (handelsmissie, staatsbezoek). */
export interface ImproveRelationsAction {
  type: 'improveRelations';
  countryId: string;
  target: string;
}

/** Stel sancties in tegen een ander land, of hef ze op. */
export interface SetSanctionsAction {
  type: 'setSanctions';
  countryId: string;
  target: string;
  active: boolean;
}

export type Action =
  | SetTaxRateAction
  | SetSpendingAction
  | FundProjectAction
  | ChangeBureaucracyAction
  | SetLawAction
  | ImproveRelationsAction
  | SetSanctionsAction;
