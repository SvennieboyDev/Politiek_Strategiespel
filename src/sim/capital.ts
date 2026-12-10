// Politiek vermogen: het dagbudget en wat besluiten kosten. Een besluit kost
// meer naarmate het groter is, ingaat tegen de publieke opinie en de
// bureaucratie hoger is.

import type { Action, SetSpendingAction, SetTaxRateAction } from './actions';
import {
  BUREAUCRACY_ACTION,
  CAPITAL_MAX,
  CAPITAL_MIN,
  OPINION_COST_FACTOR,
  OPINION_COST_MAX,
  OPINION_COST_MIN,
  RELATIONS_ACTION_COST,
  SANCTIONS_COST,
  SPENDING_CHANGE_COST,
  TAX_CHANGE_COST,
} from './balance';
import { countrySatisfactionTarget } from './satisfaction';
import { GROUP_IDS } from './types';
import type { Country } from './types';
import { countryGroupSize } from './aggregate';
import { LAWS } from '../data/laws';
import { lawOpinionFactor } from './laws';

/** Dagbudget aan politiek vermogen bij een bepaalde populariteit. */
export function capitalBudget(popularity: number): number {
  return Math.round(CAPITAL_MIN + ((CAPITAL_MAX - CAPITAL_MIN) * popularity) / 100);
}

/** Hoge bureaucratie maakt alles duurder: 0 → ×0,5, 50 → ×1, 100 → ×1,5. */
export function bureaucracyCostFactor(bureaucracy: number): number {
  return 0.5 + bureaucracy / 100;
}

/** Gemiddelde doeltevredenheid van alle volwassenen. */
export function overallTarget(country: Country): number {
  let weight = 0;
  let total = 0;
  for (const group of GROUP_IDS) {
    const size = countryGroupSize(country, group);
    total += countrySatisfactionTarget(country, group).target * size;
    weight += size;
  }
  return weight > 0 ? total / weight : 0;
}

/** Wijzigt één belasting of uitgavenpost, zonder controle. */
export function changePolicy(country: Country, action: SetTaxRateAction | SetSpendingAction) {
  if (action.type === 'setTaxRate') country.policy.taxes[action.tax] = action.value;
  else country.policy.spending[action.category] = action.value;
}

/** Wat een actie kost aan politiek vermogen (afgerond naar boven). */
export function actionCost(country: Country, action: Action): number {
  switch (action.type) {
    case 'setTaxRate':
    case 'setSpending': {
      const size =
        action.type === 'setTaxRate'
          ? Math.abs(action.value - country.policy.taxes[action.tax]) * 100 * TAX_CHANGE_COST
          : Math.abs(action.value / country.policy.spending[action.category] - 1) *
            100 *
            SPENDING_CHANGE_COST;
      if (!Number.isFinite(size) || size === 0) return size === 0 ? 0 : 1;

      // Publieke opinie: hoeveel punten verandert de gemiddelde doeltevredenheid?
      const after = structuredClone(country);
      changePolicy(after, action);
      const opinion = overallTarget(after) - overallTarget(country);
      const opinionFactor = Math.min(
        OPINION_COST_MAX,
        Math.max(OPINION_COST_MIN, 1 - OPINION_COST_FACTOR * opinion),
      );
      const cost = size * opinionFactor * bureaucracyCostFactor(country.politics.bureaucracy);
      return Math.max(1, Math.ceil(cost));
    }
    case 'fundProject':
      return Math.max(0, Math.round(action.amount));
    case 'changeBureaucracy':
      return BUREAUCRACY_ACTION[action.direction].cost;
    case 'setLaw': {
      const steps = Math.abs(action.value - country.laws[action.law]);
      const cost =
        LAWS[action.law].cost *
        steps *
        lawOpinionFactor(country, action.law, action.value) *
        bureaucracyCostFactor(country.politics.bureaucracy);
      return Math.max(1, Math.ceil(cost));
    }
    case 'improveRelations':
      return Math.ceil(RELATIONS_ACTION_COST * bureaucracyCostFactor(country.politics.bureaucracy));
    case 'setSanctions':
      return SANCTIONS_COST;
  }
}
