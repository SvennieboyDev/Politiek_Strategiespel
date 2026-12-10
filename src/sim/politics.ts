// Populariteit, bureaucratie, braindrain en het dagbudget aan politiek vermogen.

import { countryGdp } from './aggregate';
import {
  BRAIN_DRAIN_MAX,
  BRAIN_DRAIN_THRESHOLD,
  BUREAUCRACY_CREEP,
  BUREAUCRACY_PER_DECISION,
  BUREAUCRACY_WAGE_EFFECT,
} from './balance';
import { capitalBudget } from './capital';
import type { PoliticsReport, ReportEvent } from './report';
import { GROUP_IDS } from './types';
import type { Country } from './types';

/** Populariteit: gemiddelde tevredenheid van alle volwassenen. */
export function popularity(country: Country): number {
  let weight = 0;
  let total = 0;
  for (const region of country.regions) {
    for (const id of GROUP_IDS) {
      const g = region.groups[id];
      total += g.satisfaction * g.size;
      weight += g.size;
    }
  }
  return weight > 0 ? total / weight : 0;
}

/** Verandering van de bureaucratie per speldag (zonder acties om die direct te wijzigen). */
export function bureaucracyDrift(country: Country, decisions: number): number {
  const share = country.policy.spending.civilServiceWages / countryGdp(country);
  const wageDeviation = (share / country.economy.reference.spendingShares.civilServiceWages - 1) * 100;
  return BUREAUCRACY_CREEP + BUREAUCRACY_PER_DECISION * decisions + BUREAUCRACY_WAGE_EFFECT * wageDeviation;
}

/**
 * Werkt de politiek van één land bij aan het eind van de dag. Wijzigt het land.
 * `decisions` is het aantal doorgevoerde belasting- en uitgavenbesluiten.
 */
export function updatePolitics(
  country: Country,
  decisions: number,
  capitalSpent: number,
): { report: PoliticsReport; events: ReportEvent[] } {
  const p = country.politics;
  const popularityBefore = p.popularity;
  const bureaucracyBefore = p.bureaucracy;
  const events: ReportEvent[] = [];

  p.bureaucracy = Math.min(100, Math.max(0, p.bureaucracy + bureaucracyDrift(country, decisions)));
  p.popularity = popularity(country);

  // Braindrain: bij zeer lage populariteit vertrekken ondernemers en studenten.
  if (p.popularity < BRAIN_DRAIN_THRESHOLD) {
    const share = ((BRAIN_DRAIN_THRESHOLD - p.popularity) / BRAIN_DRAIN_THRESHOLD) * BRAIN_DRAIN_MAX;
    let people = 0;
    for (const region of country.regions) {
      for (const id of ['entrepreneurs', 'students'] as const) {
        const leaving = Math.round(region.groups[id].size * share);
        region.groups[id].size -= leaving;
        people += leaving;
      }
    }
    if (people > 0) events.push({ type: 'brainDrain', countryId: country.id, people });
  }

  // Niet-besteed vermogen vervalt; morgen is er een nieuw dagbudget.
  p.capital = capitalBudget(p.popularity);

  return {
    report: {
      countryId: country.id,
      popularityBefore,
      popularityAfter: p.popularity,
      bureaucracyBefore,
      bureaucracyAfter: p.bureaucracy,
      capitalSpent,
      capitalNext: p.capital,
    },
    events,
  };
}
