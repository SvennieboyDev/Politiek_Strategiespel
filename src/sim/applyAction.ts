// Eén actie controleren, betalen met politiek vermogen en uitvoeren. Wordt
// gebruikt door simulateDay, en door de interface om vooraf te laten zien wat
// klaargezette besluiten kosten.

import { findProject } from '../data/projects';
import type { Action } from './actions';
import { countryGdp } from './aggregate';
import { BUREAUCRACY_ACTION, SPENDING_MAX_SHARE_OF_GDP, TAX_LIMITS } from './balance';
import { actionCost, changePolicy } from './capital';
import { LAWS } from '../data/laws';
import { lawUnemploymentChange } from './laws';
import type { RejectionReason, ReportEvent } from './report';
import type { Country } from './types';

export function maxSpending(country: Country): number {
  return countryGdp(country) * SPENDING_MAX_SHARE_OF_GDP;
}

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

function reject(action: Action, reason: RejectionReason): ReportEvent {
  return { type: 'actionRejected', action, reason };
}

/** Controleert en voert een actie uit op het land (wijzigt het). */
export function applyAction(country: Country, action: Action): { event: ReportEvent; cost: number } {
  const invalid = validate(country, action);
  if (invalid) return { event: reject(action, invalid), cost: 0 };

  // Bij een project betaal je nooit meer dan er nog in de pot moet.
  if (action.type === 'fundProject') {
    const { projectId, amount } = action;
    const info = findProject(projectId)!;
    const saved = country.projects.find((p) => p.id === projectId)?.saved ?? 0;
    action = { ...action, amount: Math.min(amount, info.capitalCost - saved) };
  }

  const cost = actionCost(country, action);
  if (cost > country.politics.capital) return { event: reject(action, 'notEnoughCapital'), cost: 0 };
  country.politics.capital -= cost;

  switch (action.type) {
    case 'setTaxRate': {
      const from = country.policy.taxes[action.tax];
      changePolicy(country, action);
      return {
        event: { type: 'taxChanged', countryId: country.id, tax: action.tax, from, to: action.value },
        cost,
      };
    }
    case 'setSpending': {
      const from = country.policy.spending[action.category];
      changePolicy(country, action);
      return {
        event: {
          type: 'spendingChanged',
          countryId: country.id,
          category: action.category,
          from,
          to: action.value,
        },
        cost,
      };
    }
    case 'fundProject':
      return { event: fundProject(country, action.projectId, action.amount), cost };
    case 'changeBureaucracy': {
      const b = country.politics.bureaucracy + BUREAUCRACY_ACTION[action.direction].change;
      country.politics.bureaucracy = Math.min(100, Math.max(0, b));
      return {
        event: { type: 'bureaucracyAction', countryId: country.id, direction: action.direction },
        cost,
      };
    }
    case 'setLaw': {
      const from = country.laws[action.law];
      country.laws[action.law] = action.value;
      const shift = lawUnemploymentChange(action.law, from, action.value);
      for (const region of country.regions) region.economy.naturalUnemploymentRate += shift;
      return {
        event: { type: 'lawChanged', countryId: country.id, law: action.law, from, to: action.value },
        cost,
      };
    }
    case 'improveRelations':
      return { event: { type: 'relationsImproved', countryId: country.id, target: action.target }, cost };
    case 'setSanctions':
      if (action.active) country.sanctions.push(action.target);
      else country.sanctions = country.sanctions.filter((t) => t !== action.target);
      return {
        event: { type: 'sanctionsChanged', countryId: country.id, target: action.target, active: action.active },
        cost,
      };
  }
}

function validate(country: Country, action: Action): RejectionReason | null {
  switch (action.type) {
    case 'setTaxRate': {
      const { min, max } = TAX_LIMITS[action.tax];
      return inRange(action.value, min, max) ? null : 'outOfRange';
    }
    case 'setSpending':
      return inRange(action.value, 0, maxSpending(country)) ? null : 'outOfRange';
    case 'fundProject': {
      if (findProject(action.projectId)?.countryId !== country.id) return 'unknownProject';
      const state = country.projects.find((p) => p.id === action.projectId);
      if (state && state.status !== 'saving') return 'projectNotOpen';
      return inRange(action.amount, 1, Number.MAX_SAFE_INTEGER) ? null : 'outOfRange';
    }
    case 'changeBureaucracy':
      return null;
    case 'setLaw': {
      const info = LAWS[action.law];
      if (!info) return 'unknownLaw';
      if (!Number.isInteger(action.value) || action.value < 0 || action.value >= info.options.length) {
        return 'outOfRange';
      }
      return action.value === country.laws[action.law] ? 'noChange' : null;
    }
    case 'improveRelations':
      return action.target === country.id ? 'unknownCountry' : null;
    case 'setSanctions': {
      if (action.target === country.id) return 'unknownCountry';
      return country.sanctions.includes(action.target) === action.active ? 'noChange' : null;
    }
  }
}

function fundProject(country: Country, projectId: string, amount: number): ReportEvent {
  let state = country.projects.find((p) => p.id === projectId);
  if (!state) {
    state = { id: projectId, status: 'saving', saved: 0, progress: 0 };
    country.projects.push(state);
  }
  state.saved += amount;
  if (state.saved >= findProject(projectId)!.capitalCost) state.status = 'building';
  return { type: 'projectFunded', countryId: country.id, projectId, amount };
}

/**
 * Voert een reeks acties uit op een kopie van het land. Voor de interface:
 * laat zien wat besluiten kosten en of het vermogen toereikend is.
 */
export function planActions(
  country: Country,
  actions: readonly Action[],
): { country: Country; costs: number[]; events: ReportEvent[] } {
  const copy = structuredClone(country);
  const costs: number[] = [];
  const events: ReportEvent[] = [];
  for (const action of actions) {
    if (action.countryId !== copy.id) {
      costs.push(0);
      events.push(reject(action, 'unknownCountry'));
      continue;
    }
    const r = applyAction(copy, action);
    costs.push(r.cost);
    events.push(r.event);
  }
  return { country: copy, costs, events };
}
