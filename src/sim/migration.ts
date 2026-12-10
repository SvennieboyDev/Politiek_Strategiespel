// Migratie tussen landen: mensen trekken naar landen waar het beter is
// (tevredener, welvarender), als de grenzen dat toelaten.

import { adultPopulation, countryGdp, countryPopulation } from './aggregate';
import {
  BORDER_FACTOR,
  IMMIGRATION_FACTOR,
  MIGRATION_MAX_DISTANCE,
  MIGRATION_MAX_INFLOW,
  MIGRATION_MAX_SHARE,
  MIGRATION_RATE,
  MIGRATION_THRESHOLD,
} from './balance';
import { distanceKm } from './diplomacy';
import type { ReportEvent } from './report';
import type { Country, GroupId, WorldState } from './types';

/** Wie er migreert: vooral werkenden, ook armen, studenten en ondernemers. */
const MIGRANTS: Array<[GroupId, number]> = [
  ['middle', 0.5],
  ['poor', 0.2],
  ['students', 0.15],
  ['entrepreneurs', 0.15],
];

/** Hoe aantrekkelijk een land is om te wonen, van 0 tot 1. */
export function attractiveness(country: Country): number {
  const perCapita = countryGdp(country) / Math.max(1, countryPopulation(country));
  const wealth = Math.min(1, Math.max(0, Math.log(perCapita / 30_000) / 2.5 + 0.5));
  return 0.5 * (country.politics.popularity / 100) + 0.5 * wealth;
}

/** Haalt mensen uit een groep, verdeeld over de regio's naar grootte. */
function moveGroup(from: Country, to: Country, group: GroupId, people: number) {
  const fromTotal = from.regions.reduce((s, r) => s + r.groups[group].size, 0);
  const toTotal = to.regions.reduce((s, r) => s + r.groups[group].size, 0);
  if (fromTotal <= 0 || toTotal <= 0) return 0;
  let moved = 0;
  for (const r of from.regions) {
    const n = Math.min(r.groups[group].size, Math.round((people * r.groups[group].size) / fromTotal));
    r.groups[group].size -= n;
    moved += n;
  }
  let placed = 0;
  let largest = to.regions[0]!;
  for (const r of to.regions) {
    const n = Math.floor((moved * r.groups[group].size) / toTotal);
    r.groups[group].size += n;
    placed += n;
    if (r.groups[group].size > largest.groups[group].size) largest = r;
  }
  largest.groups[group].size += moved - placed;
  return moved;
}

/** Rekent één speldag migratie door. Wijzigt de wereld. */
export function updateMigration(world: WorldState): ReportEvent[] {
  const events: ReportEvent[] = [];
  const appeal = new Map(world.countries.map((c) => [c.id, attractiveness(c)]));
  const adultsOf = new Map(
    world.countries.map((c) => [c.id, c.regions.reduce((s, r) => s + adultPopulation(r), 0)]),
  );
  // Eerst alle gewenste stromen, dan begrenzen op vertrek en aankomst.
  const planned: Array<[Country, Country, number]> = [];
  for (const from of world.countries) {
    const adults = adultsOf.get(from.id)!;
    const exit = BORDER_FACTOR[from.laws.borders] ?? 1;
    const flows: Array<[Country, number]> = [];
    for (const to of world.countries) {
      if (to === from) continue;
      const gap = appeal.get(to.id)! - appeal.get(from.id)! - MIGRATION_THRESHOLD;
      if (gap <= 0) continue;
      const distance = distanceKm(from.position, to.position);
      if (distance > MIGRATION_MAX_DISTANCE) continue;
      const entry = (IMMIGRATION_FACTOR[to.laws.immigration] ?? 1) * (BORDER_FACTOR[to.laws.borders] ?? 1);
      const proximity = 1 - distance / MIGRATION_MAX_DISTANCE;
      flows.push([to, adults * MIGRATION_RATE * gap * exit * entry * proximity]);
    }
    const total = flows.reduce((s, [, n]) => s + n, 0);
    const scale = total > adults * MIGRATION_MAX_SHARE ? (adults * MIGRATION_MAX_SHARE) / total : 1;
    for (const [to, n] of flows) planned.push([from, to, n * scale]);
  }
  const inflow = new Map<string, number>();
  for (const [, to, n] of planned) inflow.set(to.id, (inflow.get(to.id) ?? 0) + n);
  for (const [from, to, n] of planned) {
    const max = adultsOf.get(to.id)! * MIGRATION_MAX_INFLOW;
    const total = inflow.get(to.id)!;
    const people = Math.round(total > max ? (n * max) / total : n);
    if (people < 1) continue;
    let moved = 0;
    for (const [group, share] of MIGRANTS) moved += moveGroup(from, to, group, Math.round(people * share));
    if (moved >= 500) events.push({ type: 'migration', from: from.id, to: to.id, people: moved });
  }
  return events;
}
