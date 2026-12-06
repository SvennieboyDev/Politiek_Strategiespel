// Alle spelgetallen op één plek, zodat het balanceren makkelijk is.

import type { GroupId } from './types';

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
