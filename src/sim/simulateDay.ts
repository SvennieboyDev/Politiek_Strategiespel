// De simulatie: één pure functie. Geen React, geen DOM, geen Date.now() en geen
// Math.random(). Dezelfde state met dezelfde acties geeft altijd dezelfde uitkomst.

import type { Action } from './actions';
import { countryGdp } from './aggregate';
import { SPENDING_MAX_SHARE_OF_GDP, TAX_LIMITS, YEARS_PER_GAME_DAY } from './balance';
import { computeBudget } from './budget';
import { updateEconomy } from './economy';
import type { BudgetReport, DayReport, ReportEvent } from './report';
import { updateSatisfaction } from './satisfaction';
import type { Country, WorldState } from './types';

export function simulateDay(
  world: WorldState,
  actions: readonly Action[],
): { world: WorldState; report: DayReport } {
  // Werk op een kopie, zodat de invoer nooit verandert.
  const next: WorldState = structuredClone(world);
  const events: ReportEvent[] = [];
  const policiesBefore = next.countries.map((c) => structuredClone(c.policy));

  // Acties worden in volgorde verwerkt; bij dubbele acties wint de laatste.
  for (const action of actions) {
    events.push(applyAction(next, action));
  }

  // Economie: groei, werkloosheid, inflatie en rente, met het nieuwe beleid.
  const economies = next.countries.map((c, i) => updateEconomy(c, policiesBefore[i]!));

  // Begroting: het saldo van deze speldag verandert de staatsschuld.
  const budgets = next.countries.map(settleBudget);

  // Tevredenheid: reageert op het beleid en de economie van vandaag.
  const satisfaction = next.countries.map(updateSatisfaction);

  // Hier komen in volgende stappen populariteit, bureaucratie enzovoort.

  next.day = world.day + 1;
  return {
    world: next,
    report: { day: world.day, events, economies, budgets, satisfaction },
  };
}

/** Rekent de begroting van één speldag af. Wijzigt de staatsschuld van het land. */
function settleBudget(country: Country): BudgetReport {
  const budget = computeBudget(country);
  const balanceToday = budget.balance * YEARS_PER_GAME_DAY;
  const debtBefore = country.economy.debt;
  country.economy.debt = debtBefore - balanceToday;
  return { countryId: country.id, budget, balanceToday, debtBefore, debtAfter: country.economy.debt };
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
