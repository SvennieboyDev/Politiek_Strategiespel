// Landcijfers als optellingen van de regio's. Alles hier is puur en leest alleen.

import { GROUP_IDS } from './types';
import type { Country, GroupId, Region } from './types';

export function adultPopulation(region: Region): number {
  return GROUP_IDS.reduce((sum, id) => sum + region.groups[id].size, 0);
}

export function regionPopulation(region: Region): number {
  return region.children + adultPopulation(region);
}

/**
 * Benadering van de beroepsbevolking: alle volwassenen behalve gepensioneerden.
 * Wordt gebruikt om de werkloosheid van regio's te middelen.
 */
export function labourForce(region: Region): number {
  return adultPopulation(region) - region.groups.elderly.size;
}

export function countryPopulation(country: Country): number {
  return sum(country.regions.map(regionPopulation));
}

export function countryGdp(country: Country): number {
  return sum(country.regions.map((r) => r.economy.gdp));
}

export function countryGroupSize(country: Country, group: GroupId): number {
  return sum(country.regions.map((r) => r.groups[group].size));
}

/** Landelijke werkloosheid, gewogen naar de beroepsbevolking per regio. */
export function countryUnemploymentRate(country: Country): number {
  return weightedAverage(
    country.regions.map((r) => [r.economy.unemploymentRate, labourForce(r)]),
  );
}

/** Landelijke tevredenheid van één groep, gewogen naar groepsgrootte per regio. */
export function countryGroupSatisfaction(country: Country, group: GroupId): number {
  return weightedAverage(
    country.regions.map((r) => [r.groups[group].satisfaction, r.groups[group].size]),
  );
}

/** Gemiddelde tevredenheid van de volwassenen in een regio. */
export function regionSatisfaction(region: Region): number {
  return weightedAverage(GROUP_IDS.map((id) => [region.groups[id].satisfaction, region.groups[id].size]));
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

/** Gewogen gemiddelde van [waarde, gewicht]-paren; 0 als het totaalgewicht 0 is. */
function weightedAverage(pairs: Array<[number, number]>): number {
  const totalWeight = sum(pairs.map(([, w]) => w));
  if (totalWeight === 0) return 0;
  return sum(pairs.map(([v, w]) => v * w)) / totalWeight;
}
