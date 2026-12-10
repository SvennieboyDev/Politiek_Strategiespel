// Alle spelgetallen op één plek, zodat het balanceren makkelijk is.

import type { GroupId, TaxId } from './types';

/** Hoeveel jaar er in het land verstrijkt per speldag: 1 speldag = 1 maand. */
export const YEARS_PER_GAME_DAY = 1 / 12;

/** Tevredenheid van elke groep bij de start van het spel (schaal 0-100). */
export const START_SATISFACTION: Record<GroupId, number> = {
  poor: 45,
  middle: 55,
  entrepreneurs: 55,
  elderly: 50,
  students: 50,
};

export const SATISFACTION_MIN = 0;
export const SATISFACTION_MAX = 100;

/** Toegestaan bereik per belasting (zie TaxId voor de betekenis van de waarde). */
export const TAX_LIMITS: Record<TaxId, { min: number; max: number }> = {
  income: { min: 0, max: 0.75 },
  socialPremiums: { min: 0, max: 0.5 },
  corporate: { min: 0, max: 0.6 },
  vat: { min: 0, max: 0.4 },
  wealth: { min: 0, max: 0.05 },
  excise: { min: 0, max: 3 },
  inheritance: { min: 0, max: 0.8 },
};

/** Eén uitgavenpost mag hooguit dit deel van het bbp zijn. */
export const SPENDING_MAX_SHARE_OF_GDP = 0.25;
