// Verschuivingen binnen een land: steden groeien, en mensen schuiven tussen
// groepen (bijvoorbeeld van loon naar uitkering als de werkloosheid stijgt, of
// van loon naar eigen bedrijf als ondernemen loont).

import { adultPopulation, countryGdp, regionPopulation } from './aggregate';
import {
  CITY_BASE_GROWTH,
  CITY_GROWTH_FACTOR,
  CITY_MAX_SHARE,
  MOBILITY_RATE,
  TREND_GROWTH,
  YEARS_PER_GAME_DAY,
} from './balance';
import type { Country } from './types';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** Steden groeien met de regio mee; de mensen komen van het platteland. */
export function updateCities(country: Country) {
  for (const region of country.regions) {
    const extra = country.economy.growthRate - TREND_GROWTH + region.economy.growthBonus;
    const rate = Math.max(-0.02, CITY_BASE_GROWTH + CITY_GROWTH_FACTOR * extra);
    const factor = (1 + rate) ** YEARS_PER_GAME_DAY;
    for (const city of region.cities) city.population = Math.round(city.population * factor);
    // Steden kunnen niet groter worden dan de regio zelf.
    const total = region.cities.reduce((s, c) => s + c.population, 0);
    const max = regionPopulation(region) * CITY_MAX_SHARE;
    if (total > max) {
      for (const city of region.cities) city.population = Math.round((city.population * max) / total);
    }
  }
}

/** Groepen schuiven langzaam naar een verdeling die past bij economie en beleid. */
export function updateMobility(country: Country) {
  const { policy, economy } = country;
  const gdp = countryGdp(country);
  const benefits = policy.spending.benefits / gdp / economy.reference.spendingShares.benefits;
  const business =
    (1 - 3 * (policy.taxes.corporate - economy.reference.taxes.corporate)) *
    (1 - 15 * (policy.taxes.wealth - economy.reference.taxes.wealth)) *
    (1 + 5 * (economy.growthRate - TREND_GROWTH));

  for (const region of country.regions) {
    const adults = adultPopulation(region);
    const e = region.economy;
    const jobs = e.unemploymentRate / Math.max(0.01, e.naturalUnemploymentRate);
    const poorTarget = clamp(region.baseShares.poor * jobs * benefits ** 0.3, 0.01, 0.6);
    const entTarget = clamp(region.baseShares.entrepreneurs * business, 0.01, 0.5);

    const g = region.groups;
    const toPoor = Math.round((poorTarget * adults - g.poor.size) * MOBILITY_RATE);
    const toEnt = Math.round((entTarget * adults - g.entrepreneurs.size) * MOBILITY_RATE);
    // De middenklasse levert (of ontvangt) de mensen, maar raakt nooit leeg.
    const available = Math.max(0, g.middle.size - 1);
    const poorMove = clamp(toPoor, -g.poor.size, available);
    const entMove = clamp(toEnt, -g.entrepreneurs.size, available - Math.max(0, poorMove));
    g.poor.size += poorMove;
    g.entrepreneurs.size += entMove;
    g.middle.size -= poorMove + entMove;
  }
}
