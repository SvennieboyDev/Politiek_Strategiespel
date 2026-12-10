// De simulatie: één pure functie. Geen React, geen DOM, geen Date.now() en geen
// Math.random(). Dezelfde state met dezelfde acties geeft altijd dezelfde uitkomst.

import type { Action } from './actions';
import { countryGdp } from './aggregate';
import { SPENDING_MAX_SHARE_OF_GDP, TAX_LIMITS } from './balance';
import type { DayReport, ReportEvent } from './report';
import type { Country, WorldState } from './types';

export function simulateDay(
  world: WorldState,
  actions: readonly Action[],
): { world: WorldState; report: DayReport } {
  // Werk op een kopie, zodat de invoer nooit verandert.
  const next: WorldState = structuredClone(world);
  const events: ReportEvent[] = [];

  // Acties worden in volgorde verwerkt; bij dubbele acties wint de laatste.
  for (const action of actions) {
    events.push(applyAction(next, action));
  }

  // Hier komen in volgende stappen de economie, tevredenheid enzovoort.

  next.day = world.day + 1;
  return { world: next, report: { day: world.day, events } };
}

function applyAction(world: WorldState, action: Action): ReportEvent {
  const country = world.countries.find((c) => c.id === action.countryId);
  if (!country) return { type: 'actionRejected', action, reason: 'unknownCountry' };

  switch (action.type) {
    case 'setTaxRate': {
      const { min, max } = TAX_LIMITS[action.tax];
      if (!inRange(action.value, min, max)) {
        return { type: 'actionRejected', action, reason: 'outOfRange' };
      }
      const from = country.policy.taxes[action.tax];
      country.policy.taxes[action.tax] = action.value;
      return { type: 'taxChanged', countryId: country.id, tax: action.tax, from, to: action.value };
    }
    case 'setSpending': {
      if (!inRange(action.value, 0, maxSpending(country))) {
        return { type: 'actionRejected', action, reason: 'outOfRange' };
      }
      const from = country.policy.spending[action.category];
      country.policy.spending[action.category] = action.value;
      return {
        type: 'spendingChanged',
        countryId: country.id,
        category: action.category,
        from,
        to: action.value,
      };
    }
  }
}

export function maxSpending(country: Country): number {
  return countryGdp(country) * SPENDING_MAX_SHARE_OF_GDP;
}

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}
