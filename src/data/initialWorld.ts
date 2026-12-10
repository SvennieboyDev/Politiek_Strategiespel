// Bouwt de beginstate van het spel uit de startdata: Nederland (CBS-cijfers per
// provincie) en de andere Europese landen (landcijfers, verdeeld over regio's).

import { START_BUREAUCRACY, START_SATISFACTION, START_WISHES, TREND_GROWTH } from '../sim/balance';
import { capitalBudget } from '../sim/capital';
import { baseRelation, sanctionEffect } from '../sim/diplomacy';
import { progressivePosition } from '../sim/laws';
import { popularity } from '../sim/politics';
import { seedToState } from '../sim/random';
import { GROUP_IDS, LAW_IDS, SPENDING_IDS, TAX_IDS } from '../sim/types';
import type { City, Country, GroupId, Groups, LawId, Policy, Region, SpendingId, TaxId, WorldState } from '../sim/types';
import { createEuropeanCountry } from './europe/createCountry';
import { PROFILES } from './europe/profiles';
import { HOSTILE_TO_WEST, STARTING_SANCTIONERS } from './europe/relations';
import { startLaws } from './europe/startLaws';
import { NL_NATIONAL, NL_PROVINCES } from './netherlands';
import type { ProvinceData } from './netherlands';
import { NL_BUDGET, NL_TAX_REVENUE } from './netherlandsBudget';
import { NL_CITIES } from './netherlandsCities';
import type { CityData } from './netherlandsCities';
import { NL_POLICY } from './netherlandsPolicy';

export const PLAYER_COUNTRY = 'NLD';

/**
 * Verdeelt een geheel aantal over groepen volgens fracties, zodat de delen
 * precies optellen tot het totaal (methode van de grootste overschotten).
 */
export function distributeInteger(total: number, shares: Record<GroupId, number>): Record<GroupId, number> {
  const shareSum = GROUP_IDS.reduce((sum, id) => sum + shares[id], 0);
  const exact = GROUP_IDS.map((id) => (total * shares[id]) / shareSum);
  const result = exact.map(Math.floor);
  let remaining = total - result.reduce((a, b) => a + b, 0);
  // Bij gelijke overschotten wint de eerste groep, zodat het deterministisch is.
  const order = GROUP_IDS.map((_, i) => i).sort(
    (a, b) => exact[b]! - result[b]! - (exact[a]! - result[a]!) || a - b,
  );
  for (const i of order) {
    if (remaining <= 0) break;
    result[i]! += 1;
    remaining -= 1;
  }
  const out = {} as Record<GroupId, number>;
  GROUP_IDS.forEach((id, i) => (out[id] = result[i]!));
  return out;
}

export function makeCities(regionId: string, list: readonly CityData[], regionPopulation: number): City[] {
  // Steden samen kunnen bij de start niet meer dan 80% van hun regio zijn.
  const total = list.reduce((s, c) => s + c.population, 0);
  const scale = Math.min(1, (regionPopulation * 0.8) / Math.max(1, total));
  return list.map((c) => ({
    id: `${regionId}-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: c.name,
    population: Math.round(c.population * scale),
    lon: c.lon,
    lat: c.lat,
    capital: c.capital ?? false,
  }));
}

export function createRegion(data: ProvinceData, cities: readonly CityData[] = []): Region {
  const children = Math.round(data.population * data.childShare);
  const sizes = distributeInteger(data.population - children, data.groupShares);
  const groups = {} as Groups;
  for (const id of GROUP_IDS) groups[id] = { size: sizes[id], satisfaction: START_SATISFACTION[id] };
  const shareSum = GROUP_IDS.reduce((s, id) => s + data.groupShares[id], 0);
  return {
    id: data.id,
    name: data.name,
    cities: makeCities(data.id, cities, data.population),
    baseShares: {
      poor: data.groupShares.poor / shareSum,
      entrepreneurs: data.groupShares.entrepreneurs / shareSum,
    },
    children,
    groups,
    economy: {
      gdp: data.gdp,
      unemploymentRate: data.unemploymentRate,
      naturalUnemploymentRate: data.unemploymentRate,
      growthBonus: 0,
    },
  };
}

/**
 * IJkt de grondslag per belasting: bij de starttarieven en het startbbp levert
 * elke belasting precies de opbrengst uit de startdata op.
 */
export function calibrateTaxBaseShares(revenue: Record<TaxId, number>, policy: Policy, gdp: number) {
  const shares = {} as Record<TaxId, number>;
  for (const tax of TAX_IDS) shares[tax] = revenue[tax] / (policy.taxes[tax] * gdp);
  return shares;
}

export function spendingShares(policy: Policy, gdp: number): Record<SpendingId, number> {
  const shares = {} as Record<SpendingId, number>;
  for (const id of SPENDING_IDS) shares[id] = policy.spending[id] / gdp;
  return shares;
}

/** Opinie bij de start: half de huidige wetten, half hoe progressief het land is. */
export function startOpinion(laws: Record<LawId, number>, progressive: number): Record<LawId, number> {
  const opinion = {} as Record<LawId, number>;
  for (const law of LAW_IDS) opinion[law] = 0.5 * laws[law] + 0.5 * progressivePosition(law, progressive);
  return opinion;
}

/** Vult de politiek in (populariteit en vermogen) zodra de rest van het land klaar is. */
export function finishCountry(country: Country): Country {
  country.politics.popularity = popularity(country);
  country.politics.capital = capitalBudget(country.politics.popularity);
  return country;
}

export function createNetherlands(): Country {
  const regions = NL_PROVINCES.map((p) => createRegion(p, NL_CITIES.filter((c) => c.region === p.id)));
  const policy = structuredClone(NL_POLICY);
  const gdp = regions.reduce((sum, r) => sum + r.economy.gdp, 0);
  const laws = startLaws('NLD', '222101212', 0.8);
  return finishCountry({
    id: PLAYER_COUNTRY,
    name: 'Nederland',
    leader: 'Jij',
    position: [4.9, 52.373],
    progressive: 0.8,
    eu: true,
    nato: true,
    regions,
    economy: {
      inflation: NL_NATIONAL.inflation,
      debt: NL_NATIONAL.debt,
      interestRate: NL_BUDGET.interestRate,
      taxBaseShares: calibrateTaxBaseShares(NL_TAX_REVENUE, policy, gdp),
      otherRevenue: NL_BUDGET.otherRevenue,
      otherSpending: NL_BUDGET.otherSpending,
      growthRate: TREND_GROWTH,
      reference: {
        taxes: { ...policy.taxes },
        spendingShares: spendingShares(policy, gdp),
        laws: { ...laws },
        sanctionEffect: 0,
        debtRatio: NL_NATIONAL.debt / gdp,
        interestRate: NL_BUDGET.interestRate,
      },
    },
    policy,
    wishes: structuredClone(START_WISHES),
    politics: { popularity: 0, bureaucracy: START_BUREAUCRACY, capital: 0 },
    projects: [],
    laws,
    opinion: startOpinion(laws, 0.8),
    relations: {},
    sanctions: [],
  });
}

/**
 * De hele wereld bij de start. Met `only` maak je een kleinere wereld
 * (bijvoorbeeld alleen Nederland, voor snelle tests).
 */
export function createInitialWorld(seed: number, only?: readonly string[]): WorldState {
  const netherlands = createNetherlands();
  const others = PROFILES.filter((p) => !only || only.includes(p.id)).map((p) =>
    createEuropeanCountry(p, netherlands),
  );
  const countries = !only || only.includes(PLAYER_COUNTRY) ? [netherlands, ...others] : others;

  // Relaties en sancties bij de start.
  for (const a of countries) {
    for (const b of countries) if (a !== b) a.relations[b.id] = Math.round(baseRelation(a, b)) || 0;
    if (STARTING_SANCTIONERS.has(a.id)) {
      a.sanctions = countries.filter((b) => HOSTILE_TO_WEST.has(b.id)).map((b) => b.id);
    }
    if (HOSTILE_TO_WEST.has(a.id)) {
      a.sanctions = countries.filter((b) => STARTING_SANCTIONERS.has(b.id)).map((b) => b.id);
    }
  }
  const world: WorldState = { day: 1, rngState: seedToState(seed), playerCountryId: PLAYER_COUNTRY, countries };
  for (const c of countries) c.economy.reference.sanctionEffect = sanctionEffect(world, c);
  return world;
}
