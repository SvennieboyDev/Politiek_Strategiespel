// Bouwt de beginstate van het spel uit de startdata.

import { START_BUREAUCRACY, START_SATISFACTION, START_WISHES, TREND_GROWTH } from '../sim/balance';
import { capitalBudget } from '../sim/capital';
import { popularity } from '../sim/politics';
import { seedToState } from '../sim/random';
import { GROUP_IDS, SPENDING_IDS, TAX_IDS } from '../sim/types';
import type {
  Country,
  GroupId,
  Groups,
  Policy,
  Region,
  SpendingId,
  TaxId,
  WorldState,
} from '../sim/types';
import { NL_NATIONAL, NL_PROVINCES } from './netherlands';
import { NL_BUDGET, NL_TAX_REVENUE } from './netherlandsBudget';
import { NL_POLICY } from './netherlandsPolicy';
import type { ProvinceData } from './netherlands';

/**
 * Verdeelt een geheel aantal over groepen volgens fracties, zodat de delen
 * precies optellen tot het totaal (methode van de grootste overschotten).
 */
export function distributeInteger(
  total: number,
  shares: Record<GroupId, number>,
): Record<GroupId, number> {
  const shareSum = GROUP_IDS.reduce((sum, id) => sum + shares[id], 0);
  const exact = GROUP_IDS.map((id) => (total * shares[id]) / shareSum);
  const result = exact.map(Math.floor);
  let remaining = total - result.reduce((a, b) => a + b, 0);

  // Geef de overgebleven personen aan de groepen met het grootste overschot.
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
  GROUP_IDS.forEach((id, i) => {
    out[id] = result[i]!;
  });
  return out;
}

export function createRegion(data: ProvinceData): Region {
  const children = Math.round(data.population * data.childShare);
  const sizes = distributeInteger(data.population - children, data.groupShares);

  const groups = {} as Groups;
  for (const id of GROUP_IDS) {
    groups[id] = { size: sizes[id], satisfaction: START_SATISFACTION[id] };
  }

  return {
    id: data.id,
    name: data.name,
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
export function calibrateTaxBaseShares(
  revenue: Record<TaxId, number>,
  policy: Policy,
  gdp: number,
): Record<TaxId, number> {
  const shares = {} as Record<TaxId, number>;
  for (const tax of TAX_IDS) {
    shares[tax] = revenue[tax] / (policy.taxes[tax] * gdp);
  }
  return shares;
}

function spendingShares(policy: Policy, gdp: number): Record<SpendingId, number> {
  const shares = {} as Record<SpendingId, number>;
  for (const id of SPENDING_IDS) shares[id] = policy.spending[id] / gdp;
  return shares;
}

export function createNetherlands(): Country {
  const regions = NL_PROVINCES.map(createRegion);
  const policy = structuredClone(NL_POLICY);
  const gdp = regions.reduce((sum, r) => sum + r.economy.gdp, 0);
  const country: Country = {
    id: 'nl',
    name: 'Nederland',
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
      },
    },
    policy,
    wishes: structuredClone(START_WISHES),
    politics: { popularity: 0, bureaucracy: START_BUREAUCRACY, capital: 0 },
    projects: [],
  };
  country.politics.popularity = popularity(country);
  country.politics.capital = capitalBudget(country.politics.popularity);
  return country;
}

export function createInitialWorld(seed: number): WorldState {
  return {
    day: 1,
    rngState: seedToState(seed),
    countries: [createNetherlands()],
  };
}
