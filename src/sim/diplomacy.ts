// Diplomatie: relaties tussen landen en sancties. Relaties bewegen langzaam naar
// een normaal niveau (EU, NAVO, buren, bijzondere banden, en hoe repressief een
// land is), en springen op door besluiten van landen.

import { SPECIAL_RELATIONS, HOSTILE_TO_WEST } from '../data/europe/relations';
import { lawEffects } from '../data/laws';
import { countryGdp } from './aggregate';
import {
  RELATIONS_BASE,
  RELATIONS_DRIFT,
  RELATIONS_EU,
  RELATIONS_HOSTILE,
  RELATIONS_IMPROVE_THEM,
  RELATIONS_IMPROVE_US,
  RELATIONS_NATO,
  RELATIONS_NEIGHBOUR,
  SANCTION_ACTOR_EFFECT,
  SANCTION_TARGET_EFFECT,
  SANCTIONS_LIFTED_RELATIONS,
  SANCTIONS_RELATIONS,
} from './balance';
import { lawRelationsChange } from './laws';
import type { ReportEvent } from './report';
import { LAW_IDS } from './types';
import type { Country, WorldState } from './types';

const clamp = (x: number) => Math.min(100, Math.max(-100, x));

/** Afstand in km tussen twee punten [lengtegraad, breedtegraad]. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function special(a: string, b: string): number {
  let total = 0;
  for (const [x, y, v] of SPECIAL_RELATIONS) if ((x === a && y === b) || (x === b && y === a)) total += v;
  return total;
}

/** Hoe `b` er door zijn wetten bij `a` op staat (alleen progressieve landen tellen dat zwaar). */
function repressionPenalty(a: Country, b: Country): number {
  let penalty = 0;
  for (const law of LAW_IDS) penalty += lawEffects(law, b.laws[law]).relations ?? 0;
  return penalty * a.progressive;
}

/** De relatie waar `a` vanzelf naartoe beweegt in hoe hij over `b` denkt. */
export function baseRelation(a: Country, b: Country): number {
  let r = RELATIONS_BASE + special(a.id, b.id) + repressionPenalty(a, b);
  if (a.eu && b.eu) r += RELATIONS_EU;
  if (a.nato && b.nato) r += RELATIONS_NATO;
  if (distanceKm(a.position, b.position) < 1000) r += RELATIONS_NEIGHBOUR;
  const westA = a.eu || a.nato;
  const westB = b.eu || b.nato;
  if ((HOSTILE_TO_WEST.has(a.id) && westB) || (HOSTILE_TO_WEST.has(b.id) && westA)) r += RELATIONS_HOSTILE;
  return clamp(r);
}

/** Hoe zwaar `other` meetelt voor `country` (groot en dichtbij telt zwaar). */
function weight(country: Country, other: Country): number {
  const g = countryGdp(other);
  const share = g / (g + countryGdp(country));
  return share * (distanceKm(country.position, other.position) < 1500 ? 1 : 0.6);
}

/** Groei-effect per jaar van alle sancties die dit land raken (als doel én als zender). */
export function sanctionEffect(world: WorldState, country: Country): number {
  let untouched = 1;
  let actor = 0;
  for (const other of world.countries) {
    if (other.id === country.id) continue;
    if (other.sanctions.includes(country.id)) untouched *= 1 - weight(country, other) * 0.5;
    if (country.sanctions.includes(other.id)) actor += SANCTION_ACTOR_EFFECT * weight(country, other);
  }
  return SANCTION_TARGET_EFFECT * (1 - untouched) + actor;
}

/** Verwerkt de diplomatieke gevolgen van de besluiten van vandaag. Wijzigt de wereld. */
export function applyDiplomacyEvents(world: WorldState, events: readonly ReportEvent[]) {
  const find = (id: string) => world.countries.find((c) => c.id === id);
  const change = (from: Country | undefined, about: string, points: number) => {
    if (from) from.relations[about] = clamp((from.relations[about] ?? 0) + points);
  };
  for (const e of events) {
    if (e.type === 'relationsImproved') {
      change(find(e.target), e.countryId, RELATIONS_IMPROVE_THEM);
      change(find(e.countryId), e.target, RELATIONS_IMPROVE_US);
    } else if (e.type === 'sanctionsChanged') {
      change(find(e.target), e.countryId, e.active ? SANCTIONS_RELATIONS : SANCTIONS_LIFTED_RELATIONS);
    } else if (e.type === 'lawChanged') {
      const points = lawRelationsChange(e.law, e.from, e.to);
      if (points === 0) continue;
      for (const other of world.countries) {
        if (other.id !== e.countryId) change(other, e.countryId, points * other.progressive);
      }
    }
  }
}

/** Relaties bewegen elke speldag een stukje terug naar hun normale niveau. */
export function updateRelations(world: WorldState) {
  for (const a of world.countries) {
    for (const b of world.countries) {
      if (a === b) continue;
      const now = a.relations[b.id] ?? 0;
      const target = baseRelation(a, b) + (a.sanctions.includes(b.id) || b.sanctions.includes(a.id) ? -20 : 0);
      a.relations[b.id] = clamp(now + RELATIONS_DRIFT * (target - now));
    }
  }
}
