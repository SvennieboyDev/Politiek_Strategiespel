// Maakt een Europees land (niet Nederland) uit zijn landcijfers. De cijfers worden
// over de regio's verdeeld met de gewichten uit regions.json (een SCHATTING op
// basis van steden en oppervlakte, zie scripts/build-map.mjs). Belastinggrondslagen
// en de verdeling van de uitgaven volgen het Nederlandse patroon, geschaald naar
// de omvang van de overheid in dat land.

import { START_BUREAUCRACY, START_SATISFACTION, START_WISHES, TREND_GROWTH } from '../../sim/balance';
import { computeBudget } from '../../sim/budget';
import { GROUP_IDS, SPENDING_IDS } from '../../sim/types';
import type { Country, GroupId, Groups, Policy, Region } from '../../sim/types';
import { distributeInteger, finishCountry, makeCities, spendingShares, startOpinion } from '../initialWorld';
import citiesJson from './cities.json';
import type { CountryProfile } from './profiles';
import regionsJson from './regions.json';
import { startLaws } from './startLaws';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** Verdeling van de volwassenen over de groepen, afgeleid uit de landcijfers. */
export function groupShares(p: CountryProfile): Record<GroupId, number> {
  const elderly = p.elderly / (1 - p.young);
  const students = 0.05;
  const poor = clamp(0.03 + 1.2 * p.unemployment, 0.04, 0.3);
  const entrepreneurs = p.selfEmployed * (1 - elderly - students - poor);
  return { poor, middle: 1 - elderly - students - poor - entrepreneurs, entrepreneurs, elderly, students };
}

function elderlyShareOfAdults(country: Country): number {
  let elderly = 0;
  let adults = 0;
  for (const r of country.regions) {
    for (const id of GROUP_IDS) adults += r.groups[id].size;
    elderly += r.groups.elderly.size;
  }
  return elderly / adults;
}

export function createEuropeanCountry(p: CountryProfile, netherlands: Country): Country {
  const shares = groupShares(p);
  const list = regionsJson.filter((r) => r.country === p.id);
  const popSum = list.reduce((s, r) => s + r.popWeight, 0);
  const gdpSum = list.reduce((s, r) => s + r.gdpWeight, 0);
  const cities = citiesJson.filter((c) => c.country === p.id);

  const regions: Region[] = list.map((r) => {
    const population = Math.max(1000, Math.round((p.population * r.popWeight) / popSum));
    const children = Math.round(population * p.young);
    const sizes = distributeInteger(population - children, shares);
    const groups = {} as Groups;
    for (const id of GROUP_IDS) groups[id] = { size: sizes[id], satisfaction: START_SATISFACTION[id] };
    return {
      id: r.id,
      name: r.name,
      cities: makeCities(r.id, cities.filter((c) => c.region === r.id), population),
      baseShares: { poor: shares.poor, entrepreneurs: shares.entrepreneurs },
      children,
      groups,
      economy: {
        gdp: Math.max(1e7, (p.gdp * r.gdpWeight) / gdpSum),
        unemploymentRate: p.unemployment,
        naturalUnemploymentRate: p.unemployment,
        growthBonus: 0,
      },
    };
  });
  const gdp = regions.reduce((s, r) => s + r.economy.gdp, 0);

  // Uitgaven: het Nederlandse patroon, geschaald naar de omvang van de overheid.
  const nl = netherlands.economy;
  const nlGdp = netherlands.regions.reduce((s, r) => s + r.economy.gdp, 0);
  const nlSpending = SPENDING_IDS.reduce((s, id) => s + netherlands.policy.spending[id], nl.otherSpending) / nlGdp;
  const scale = p.spending / nlSpending;
  const ageing = shares.elderly / elderlyShareOfAdults(netherlands);
  const policy: Policy = {
    taxes: { ...p.taxes, excise: 1 },
    spending: {} as Policy['spending'],
  };
  for (const id of SPENDING_IDS) {
    const share = nl.reference.spendingShares[id] * scale * (id === 'statePension' ? ageing : 1);
    policy.spending[id] = share * gdp;
  }

  const laws = startLaws(p.id, p.laws, p.progressive);
  const capital = cities.find((c) => c.capital) ?? cities[0];
  const country: Country = {
    id: p.id,
    name: p.name,
    leader: p.leader,
    position: capital ? [capital.lon, capital.lat] : [10, 50],
    progressive: p.progressive,
    eu: p.eu,
    nato: p.nato,
    regions,
    economy: {
      inflation: p.inflation,
      debt: p.debt * gdp,
      interestRate: 0.015 + 0.03 * Math.max(0, p.debt - 0.6),
      taxBaseShares: { ...nl.taxBaseShares },
      otherRevenue: (nl.otherRevenue / nlGdp) * gdp,
      otherSpending: 0,
      growthRate: TREND_GROWTH,
      reference: {
        taxes: { ...policy.taxes },
        spendingShares: spendingShares(policy, gdp),
        laws: { ...laws },
        sanctionEffect: 0,
        debtRatio: p.debt,
        interestRate: 0.015 + 0.03 * Math.max(0, p.debt - 0.6),
      },
    },
    policy,
    wishes: structuredClone(START_WISHES),
    politics: { popularity: 0, bureaucracy: START_BUREAUCRACY, capital: 0 },
    projects: [],
    laws,
    opinion: startOpinion(laws, p.progressive),
    relations: {},
    sanctions: [],
  };

  // De overige uitgaven sluiten de begroting op het echte saldo van 2023.
  const budget = computeBudget(country);
  const other = budget.totalRevenue - budget.totalSpending - p.balance * gdp;
  const minimum = 0.02 * gdp;
  country.economy.otherSpending = Math.max(minimum, other);
  if (other < minimum) country.economy.otherRevenue += minimum - other;
  return finishCountry(country);
}
