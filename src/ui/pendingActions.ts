// De acties die de speler vandaag klaarzet. Per schuifregelaar is er hooguit
// één actie; zet de speler hem terug op de huidige waarde, dan verdwijnt die.

import type { Action } from '../sim/actions';
import type { Country, Policy } from '../sim/types';

function sameControl(a: Action, b: Action): boolean {
  if (a.countryId !== b.countryId) return false;
  if (a.type === 'setTaxRate' && b.type === 'setTaxRate') return a.tax === b.tax;
  if (a.type === 'setSpending' && b.type === 'setSpending') return a.category === b.category;
  return false;
}

function currentValue(action: Action, policy: Policy): number {
  return action.type === 'setTaxRate'
    ? policy.taxes[action.tax]
    : policy.spending[action.category];
}

/** Voegt een actie toe of vervangt die voor dezelfde regelaar. */
export function upsertAction(pending: readonly Action[], action: Action, policy: Policy): Action[] {
  const rest = pending.filter((a) => !sameControl(a, action));
  return currentValue(action, policy) === action.value ? rest : [...rest, action];
}

/**
 * Een kopie van het land met de klaargezette besluiten erin, alleen om vooraf
 * te laten zien wat ze doen. De echte state verandert pas in simulateDay.
 */
export function previewCountry(country: Country, pending: readonly Action[]): Country {
  const policy = structuredClone(country.policy);
  for (const a of pending) {
    if (a.countryId !== country.id) continue;
    if (a.type === 'setTaxRate') policy.taxes[a.tax] = a.value;
    else policy.spending[a.category] = a.value;
  }
  return { ...country, policy };
}
