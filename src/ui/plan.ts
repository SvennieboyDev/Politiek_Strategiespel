// Wat de klaargezette besluiten kosten en wat het land erna is (alleen voor de interface).

import type { Action } from '../sim/actions';
import { actionCost } from '../sim/capital';
import { planActions } from '../sim/applyAction';
import type { Country } from '../sim/types';

export interface Plan {
  /** Het land na de besluiten. */
  country: Country;
  byAction: Map<Action, { cost: number; rejected: boolean }>;
  /** Politiek vermogen dat overblijft. */
  capitalLeft: number;
}

export function makePlan(country: Country, pending: readonly Action[]): Plan {
  const result = planActions(country, pending);
  const byAction = new Map<Action, { cost: number; rejected: boolean }>();
  pending.forEach((action, i) => {
    const event = result.events[i]!;
    const rejected = event.type === 'actionRejected';
    // Bij een geweigerd besluit tonen we wat het gekost zou hebben.
    const cost = rejected ? actionCost(result.country, action) : result.costs[i]!;
    byAction.set(action, { cost, rejected });
  });
  return { country: result.country, byAction, capitalLeft: result.country.politics.capital };
}
