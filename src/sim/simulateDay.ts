// De simulatie: één pure functie. Geen React, geen DOM, geen Date.now() en geen
// Math.random(). Dezelfde state met dezelfde acties geeft altijd dezelfde uitkomst.

import { findProject } from '../data/projects';
import type { Action } from './actions';
import { applyAction } from './applyAction';
import {
  CRACKS_SATISFACTION,
  PROJECT_DELAY_MONTHS,
  SATISFACTION_MAX,
  SATISFACTION_MIN,
  SCANDAL_SATISFACTION,
  STRIKE_GROWTH_EFFECT,
  TAX_ERROR_SHARE,
  YEARS_PER_GAME_DAY,
} from './balance';
import { computeBudget } from './budget';
import { updateCities, updateMobility } from './demographics';
import { applyDiplomacyEvents, sanctionEffect, updateRelations } from './diplomacy';
import { updateEconomy } from './economy';
import { rollIncidents } from './incidents';
import { updateOpinion } from './laws';
import { updateMigration } from './migration';
import { updatePolitics } from './politics';
import { updateProjects } from './projects';
import type { BudgetReport, Cause, DayReport, IncidentKind, ReportEvent } from './report';
import { updateSatisfaction } from './satisfaction';
import { GROUP_IDS, TAX_IDS } from './types';
import type { Country, GroupId, WorldState } from './types';

export { maxSpending } from './applyAction';

export function simulateDay(
  world: WorldState,
  actions: readonly Action[],
): { world: WorldState; report: DayReport } {
  // Werk op een kopie, zodat de invoer nooit verandert.
  const next: WorldState = structuredClone(world);
  const events: ReportEvent[] = [];
  const policiesBefore = next.countries.map((c) => structuredClone(c.policy));
  const decisions = next.countries.map(() => 0);
  const spent = next.countries.map(() => 0);

  // 1. Acties, in volgorde, betaald met politiek vermogen.
  for (const action of actions) {
    const i = next.countries.findIndex((c) => c.id === action.countryId);
    const target = 'target' in action ? action.target : null;
    if (i < 0 || (target !== null && !next.countries.some((c) => c.id === target))) {
      events.push({ type: 'actionRejected', action, reason: 'unknownCountry' });
      continue;
    }
    const { event, cost } = applyAction(next.countries[i]!, action);
    events.push(event);
    spent[i]! += cost;
    if (event.type === 'taxChanged' || event.type === 'spendingChanged' || event.type === 'lawChanged') {
      decisions[i]! += 1;
    }
  }
  applyDiplomacyEvents(next, events);

  // 2. Toevallige gebeurtenissen van vandaag.
  const incidents = next.countries.map((c) => rollIncidents(next, c));

  // 3. Economie, projecten en begroting.
  const sanctions = next.countries.map((c) => sanctionEffect(next, c) - c.economy.reference.sanctionEffect);
  const economies = next.countries.map((c, i) => {
    const extra: Cause[] = [];
    if (incidents[i]!.includes('strike')) extra.push({ kind: 'strike', value: STRIKE_GROWTH_EFFECT });
    if (Math.abs(sanctions[i]!) > 1e-9) extra.push({ kind: 'sanctions', value: sanctions[i]! });
    return updateEconomy(c, policiesBefore[i]!, extra);
  });
  next.countries.forEach((c) => events.push(...updateProjects(c)));
  const budgets = next.countries.map((c, i) => {
    const oneOff = applyIncidents(c, incidents[i]!, events);
    return settleBudget(c, oneOff);
  });

  // 4. Tevredenheid, met de klap van schandalen en dergelijke.
  const satisfaction = next.countries.map((c, i) => {
    const report = updateSatisfaction(c);
    for (const incident of incidents[i]!) {
      if (incident === 'scandal') shiftSatisfaction(c, GROUP_IDS, SCANDAL_SATISFACTION);
      if (incident === 'cracks') shiftSatisfaction(c, ['poor', 'elderly'], CRACKS_SATISFACTION);
    }
    return report;
  });

  // 5. Steden, groepen en migratie.
  next.countries.forEach((c) => {
    updateCities(c);
    updateMobility(c);
  });
  events.push(...updateMigration(next));

  // 6. Politiek: populariteit, bureaucratie, opinie, relaties en het vermogen voor morgen.
  const politics = next.countries.map((c, i) => {
    const r = updatePolitics(c, decisions[i]!, spent[i]!);
    events.push(...r.events);
    updateOpinion(c);
    return r.report;
  });
  updateRelations(next);

  next.day = world.day + 1;
  return {
    world: next,
    report: { day: world.day, events, economies, budgets, satisfaction, politics },
  };
}

/** Voert de incidenten uit (behalve tevredenheid) en geeft eenmalige kosten terug. */
function applyIncidents(country: Country, incidents: IncidentKind[], events: ReportEvent[]): number {
  let oneOff = 0;
  for (const incident of incidents) {
    if (incident === 'taxError') {
      const budget = computeBudget(country);
      const monthly = TAX_IDS.reduce((s, t) => s + budget.taxRevenue[t], 0) * YEARS_PER_GAME_DAY;
      const amount = monthly * TAX_ERROR_SHARE;
      oneOff += amount;
      events.push({ type: 'incident', countryId: country.id, incident, amount });
    } else if (incident === 'projectDelay') {
      const project = country.projects.find((p) => p.status === 'building');
      const info = project && findProject(project.id);
      if (project && info) {
        project.progress = Math.max(0.001, project.progress - PROJECT_DELAY_MONTHS / info.months);
        events.push({ type: 'incident', countryId: country.id, incident, projectId: project.id });
      }
    } else {
      events.push({ type: 'incident', countryId: country.id, incident });
    }
  }
  return oneOff;
}

function shiftSatisfaction(country: Country, groups: readonly GroupId[], points: number) {
  for (const region of country.regions) {
    for (const id of groups) {
      const g = region.groups[id];
      g.satisfaction = Math.min(SATISFACTION_MAX, Math.max(SATISFACTION_MIN, g.satisfaction + points));
    }
  }
}

/** Rekent de begroting van één speldag af. Wijzigt de staatsschuld van het land. */
function settleBudget(country: Country, oneOffCosts: number): BudgetReport {
  const budget = computeBudget(country);
  const balanceToday = budget.balance * YEARS_PER_GAME_DAY - oneOffCosts;
  const debtBefore = country.economy.debt;
  country.economy.debt = debtBefore - balanceToday;
  return {
    countryId: country.id,
    budget,
    balanceToday,
    oneOffCosts,
    debtBefore,
    debtAfter: country.economy.debt,
  };
}
