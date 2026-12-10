// De acties die de speler vandaag klaarzet. Per regelaar, project of knop is er
// hooguit één actie; staat een regelaar terug op de huidige waarde, dan vervalt die.

import type { Action } from '../sim/actions';
import type { Country } from '../sim/types';

function controlKey(a: Action): string {
  switch (a.type) {
    case 'setTaxRate':
      return `tax:${a.tax}`;
    case 'setSpending':
      return `spending:${a.category}`;
    case 'fundProject':
      return `project:${a.projectId}`;
    case 'changeBureaucracy':
      return `bureaucracy:${a.direction}`;
    case 'setLaw':
      return `law:${a.law}`;
    case 'improveRelations':
      return `relations:${a.target}`;
    case 'setSanctions':
      return `sanctions:${a.target}`;
  }
}

function isNoChange(a: Action, country: Country): boolean {
  switch (a.type) {
    case 'setTaxRate':
      return country.policy.taxes[a.tax] === a.value;
    case 'setSpending':
      return country.policy.spending[a.category] === a.value;
    case 'fundProject':
      return a.amount <= 0;
    case 'changeBureaucracy':
    case 'improveRelations':
      return false;
    case 'setLaw':
      return country.laws[a.law] === a.value;
    case 'setSanctions':
      return country.sanctions.includes(a.target) === a.active;
  }
}

/** Voegt een actie toe of vervangt die voor dezelfde regelaar. */
export function upsertAction(pending: readonly Action[], action: Action, country: Country): Action[] {
  const key = controlKey(action);
  const rest = pending.filter((a) => controlKey(a) !== key);
  return isNoChange(action, country) ? rest : [...rest, action];
}

/** Zet een knop-actie aan of uit. */
export function toggleAction(pending: readonly Action[], action: Action): Action[] {
  const key = controlKey(action);
  return pending.some((a) => controlKey(a) === key)
    ? pending.filter((a) => controlKey(a) !== key)
    : [...pending, action];
}

export function findPending<T extends Action['type']>(
  pending: readonly Action[],
  type: T,
  match: (a: Extract<Action, { type: T }>) => boolean,
): Extract<Action, { type: T }> | undefined {
  return pending.find(
    (a): a is Extract<Action, { type: T }> =>
      a.type === type && match(a as Extract<Action, { type: T }>),
  );
}
