// Toevallige gebeurtenissen, via de seeded random generator in de state.
// Per land worden er elke dag precies drie getallen getrokken, zodat de reeks
// voorspelbaar blijft, wat er ook gebeurt.

import {
  BUREAUCRACY_HIGH,
  BUREAUCRACY_LOW,
  INCIDENT_MAX_CHANCE,
  STRIKE_MAX_CHANCE,
  UNREST_THRESHOLD,
} from './balance';
import { lawStrikeFactor } from './laws';
import { nextRandom } from './random';
import type { IncidentKind } from './report';
import type { Country, WorldState } from './types';

/** Kans per speldag op een bureaucratie-incident. */
export function incidentChance(bureaucracy: number): number {
  if (bureaucracy < BUREAUCRACY_LOW) {
    return ((BUREAUCRACY_LOW - bureaucracy) / BUREAUCRACY_LOW) * INCIDENT_MAX_CHANCE;
  }
  if (bureaucracy > BUREAUCRACY_HIGH) {
    return ((bureaucracy - BUREAUCRACY_HIGH) / (100 - BUREAUCRACY_HIGH)) * INCIDENT_MAX_CHANCE;
  }
  return 0;
}

/** Kans per speldag op een staking. */
export function strikeChance(popularity: number): number {
  if (popularity >= UNREST_THRESHOLD) return 0;
  return ((UNREST_THRESHOLD - popularity) / UNREST_THRESHOLD) * STRIKE_MAX_CHANCE;
}

/** Trekt de incidenten van vandaag voor één land. Werkt de rng-toestand bij. */
export function rollIncidents(world: WorldState, country: Country): IncidentKind[] {
  const draw = () => {
    const r = nextRandom(world.rngState);
    world.rngState = r.state;
    return r.value;
  };
  const [chance, pick, strike] = [draw(), draw(), draw()];
  const result: IncidentKind[] = [];

  const b = country.politics.bureaucracy;
  if (chance < incidentChance(b)) {
    const hasProject = country.projects.some((p) => p.status === 'building');
    const options: IncidentKind[] =
      b < BUREAUCRACY_LOW
        ? ['taxError', 'scandal', ...(hasProject ? (['projectDelay'] as const) : [])]
        : ['cracks', ...(hasProject ? (['projectDelay'] as const) : [])];
    result.push(options[Math.floor(pick * options.length)]!);
  }
  if (strike < strikeChance(country.politics.popularity) * lawStrikeFactor(country)) result.push('strike');
  return result;
}
