// Grote projecten: bouwvoortgang, kosten tijdens de bouw en oplevering.

import { findProject } from '../data/projects';
import { BUREAUCRACY_HIGH, BUREAUCRACY_LOW } from './balance';
import type { ReportEvent } from './report';
import type { Country } from './types';

/**
 * Bouwsnelheid: bij normale bureaucratie 1. Hoge bureaucratie maakt bouwen
 * trager (vergunningen, procedures); lage iets sneller.
 */
export function buildSpeed(bureaucracy: number): number {
  if (bureaucracy > BUREAUCRACY_HIGH) return 1 - ((bureaucracy - BUREAUCRACY_HIGH) / 30) * 0.4;
  if (bureaucracy < BUREAUCRACY_LOW) return 1 + ((BUREAUCRACY_LOW - bureaucracy) / 35) * 0.2;
  return 1;
}

/** Kosten van alle projecten in aanbouw, in euro per jaar. */
export function projectSpending(country: Country): number {
  let total = 0;
  for (const p of country.projects) {
    if (p.status !== 'building') continue;
    const info = findProject(p.id);
    if (info) total += (info.moneyCost / info.months) * 12;
  }
  return total;
}

/** Bouwt één speldag aan alle projecten. Wijzigt het land. */
export function updateProjects(country: Country): ReportEvent[] {
  const events: ReportEvent[] = [];
  const speed = buildSpeed(country.politics.bureaucracy);

  for (const p of country.projects) {
    if (p.status !== 'building') continue;
    const info = findProject(p.id);
    if (!info) continue;
    if (p.progress === 0) {
      events.push({ type: 'projectStarted', countryId: country.id, projectId: p.id });
    }
    p.progress = Math.min(1, p.progress + speed / info.months);
    if (p.progress >= 1) {
      p.status = 'done';
      for (const region of country.regions) {
        if (info.regionIds.includes(region.id)) region.economy.growthBonus += info.growthBonus;
      }
      events.push({ type: 'projectCompleted', countryId: country.id, projectId: p.id });
    }
  }
  return events;
}
