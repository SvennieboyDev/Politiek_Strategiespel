// Het dagrapport: wat er tijdens de doorrekening van een dag is gebeurd.
// Gewone data; de interface maakt er tekst van (onder andere de dagkrant).

import type { Action } from './actions';
import type { Budget } from './budget';
import type { GroupId, LawId, SpendingId, TaxId, WishFactor } from './types';

/** Een oorzaak van een verandering, met de bijdrage (fractie per jaar). */
export type Cause =
  | { kind: 'trend'; value: number }
  | { kind: 'tax'; tax: TaxId; value: number }
  | { kind: 'spending'; category: SpendingId; value: number }
  | { kind: 'debt'; value: number }
  | { kind: 'growthGap'; value: number } // groei boven of onder de trend
  | { kind: 'reversion'; value: number } // terug naar het normale niveau
  | { kind: 'vatChange'; value: number }
  | { kind: 'exciseChange'; value: number }
  | { kind: 'unrest'; value: number } // lage populariteit: onrust
  | { kind: 'strike'; value: number }
  | { kind: 'projects'; value: number } // opgeleverde projecten
  | { kind: 'law'; law: LawId; value: number }
  | { kind: 'sanctions'; value: number };

export interface EconomyReport {
  countryId: string;
  gdpBefore: number;
  gdpAfter: number;
  /** Groei per jaar in deze speldag. */
  growthRate: number;
  growthCauses: Cause[];
  unemploymentBefore: number;
  unemploymentAfter: number;
  unemploymentCauses: Cause[];
  inflationBefore: number;
  inflationAfter: number;
  inflationCauses: Cause[];
  interestRateBefore: number;
  interestRateAfter: number;
}

export type RejectionReason =
  | 'unknownCountry'
  | 'outOfRange'
  | 'notEnoughCapital'
  | 'unknownProject'
  | 'projectNotOpen'
  | 'unknownLaw'
  | 'noChange';

/** Toevallige gebeurtenissen. */
export type IncidentKind =
  | 'taxError' // lage bureaucratie: belasting niet goed geïnd
  | 'scandal' // lage bureaucratie: schandaal
  | 'projectDelay' // te lage of te hoge bureaucratie
  | 'cracks' // hoge bureaucratie: mensen vallen tussen wal en schip
  | 'strike'; // lage populariteit

export type ReportEvent =
  | { type: 'taxChanged'; countryId: string; tax: TaxId; from: number; to: number }
  | {
      type: 'spendingChanged';
      countryId: string;
      category: SpendingId;
      from: number;
      to: number;
    }
  | { type: 'projectFunded'; countryId: string; projectId: string; amount: number }
  | { type: 'projectStarted'; countryId: string; projectId: string }
  | { type: 'projectCompleted'; countryId: string; projectId: string }
  | { type: 'bureaucracyAction'; countryId: string; direction: 'down' | 'up' }
  | {
      type: 'incident';
      countryId: string;
      incident: IncidentKind;
      /** Bij taxError: gemiste inkomsten in euro. */
      amount?: number;
      projectId?: string;
    }
  | { type: 'brainDrain'; countryId: string; people: number }
  | { type: 'lawChanged'; countryId: string; law: LawId; from: number; to: number }
  | { type: 'relationsImproved'; countryId: string; target: string }
  | { type: 'sanctionsChanged'; countryId: string; target: string; active: boolean }
  | { type: 'migration'; from: string; to: string; people: number }
  | { type: 'actionRejected'; action: Action; reason: RejectionReason };

/** De begroting van één land over de doorgerekende dag. */
export interface BudgetReport {
  countryId: string;
  /** Begroting in euro per jaar, na de besluiten van die dag. */
  budget: Budget;
  /** Saldo over deze ene speldag (negatief is een tekort). */
  balanceToday: number;
  /** Eenmalige verliezen deze dag (bijvoorbeeld een fout bij de belastingdienst). */
  oneOffCosts: number;
  debtBefore: number;
  debtAfter: number;
}

/** Bijdrage van één wens aan de doeltevredenheid van een groep. */
export interface SatisfactionCause {
  factor: WishFactor;
  /** Afwijking van normaal (eenheid: zie WishFactor). */
  deviation: number;
  /** Bijdrage in tevredenheidspunten. */
  value: number;
}

export interface GroupSatisfactionReport {
  before: number;
  after: number;
  /** Waar de tevredenheid naartoe beweegt. */
  target: number;
  causes: SatisfactionCause[];
}

/** Landelijke tevredenheid per groep (gewogen gemiddelde over de regio's). */
export interface SatisfactionReport {
  countryId: string;
  groups: Record<GroupId, GroupSatisfactionReport>;
}

export interface PoliticsReport {
  countryId: string;
  popularityBefore: number;
  popularityAfter: number;
  bureaucracyBefore: number;
  bureaucracyAfter: number;
  /** Politiek vermogen dat vandaag is besteed. */
  capitalSpent: number;
  /** Dagbudget voor de volgende dag. */
  capitalNext: number;
}

export interface DayReport {
  /** De dag die is doorgerekend. */
  day: number;
  events: ReportEvent[];
  economies: EconomyReport[];
  budgets: BudgetReport[];
  satisfaction: SatisfactionReport[];
  politics: PoliticsReport[];
}
