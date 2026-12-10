// Tevredenheid per groep per regio. Elke groep heeft wensen (in de state); hoe
// verder het land daarvan afwijkt, hoe lager de doeltevredenheid. De echte
// tevredenheid beweegt elke speldag geleidelijk naar dat doel.

import { countryGdp, countryGroupSatisfaction } from './aggregate';
import {
  INFLATION_ANCHOR,
  MAX_SATISFACTION_EFFECT_PER_WISH,
  SATISFACTION_ADJUSTMENT,
  SATISFACTION_MAX,
  SATISFACTION_MIN,
  TREND_GROWTH,
} from './balance';
import { softCap } from './economy';
import { lawSatisfactionCauses } from './laws';
import type { GroupSatisfactionReport, SatisfactionCause, SatisfactionReport } from './report';
import { GROUP_IDS } from './types';
import type { Country, GroupId, Region, WishFactor } from './types';

/** Kleinere bijdragen zijn rekenruis en tellen niet als oorzaak. */
const NEGLIGIBLE = 1e-9;

/** Hoe ver het land (of de regio) afwijkt van normaal, in de eenheid van de wens. */
export function wishDeviation(factor: WishFactor, country: Country, region: Region): number {
  const { economy, policy } = country;
  switch (factor.kind) {
    case 'tax':
      return (policy.taxes[factor.tax] - economy.reference.taxes[factor.tax]) * 100;
    case 'spending': {
      const share = policy.spending[factor.category] / countryGdp(country);
      return (share / economy.reference.spendingShares[factor.category] - 1) * 100;
    }
    case 'inflation':
      return (economy.inflation - INFLATION_ANCHOR) * 100;
    case 'unemployment':
      return (region.economy.unemploymentRate - region.economy.naturalUnemploymentRate) * 100;
    case 'growth':
      return (economy.growthRate - TREND_GROWTH) * 100;
    case 'law':
      return country.laws[factor.law] - economy.reference.laws[factor.law];
  }
}

/** Doeltevredenheid van één groep in één regio, met de bijdrage van elke wens. */
export function satisfactionTarget(
  country: Country,
  region: Region,
  group: GroupId,
): { target: number; causes: SatisfactionCause[] } {
  const { base, wishes } = country.wishes[group];
  const causes = wishes.map((wish) => {
    const deviation = wishDeviation(wish.factor, country, region);
    const value = softCap(wish.weight * deviation, MAX_SATISFACTION_EFFECT_PER_WISH);
    return { factor: wish.factor, deviation, value };
  });
  const laws = lawSatisfactionCauses(country, group);
  const raw = base + [...causes, ...laws].reduce((s, c) => s + c.value, 0);
  return { target: clamp(raw), causes: [...causes, ...laws] };
}

/** Landelijke doeltevredenheid van een groep, gewogen naar groepsgrootte per regio. */
export function countrySatisfactionTarget(
  country: Country,
  group: GroupId,
): { target: number; causes: SatisfactionCause[] } {
  let weight = 0;
  let target = 0;
  const sums = [
    ...country.wishes[group].wishes.map((w) => ({ factor: w.factor, deviation: 0, value: 0 })),
    ...lawSatisfactionCauses(country, group).map((c) => ({ factor: c.factor, deviation: 0, value: 0 })),
  ];
  for (const region of country.regions) {
    const w = region.groups[group].size;
    const r = satisfactionTarget(country, region, group);
    target += r.target * w;
    r.causes.forEach((c, i) => {
      sums[i]!.deviation += c.deviation * w;
      sums[i]!.value += c.value * w;
    });
    weight += w;
  }
  if (weight === 0) return { target: 0, causes: [] };
  const causes = sums
    .map((c) => ({ factor: c.factor, deviation: c.deviation / weight, value: c.value / weight }))
    .filter((c) => Math.abs(c.value) > NEGLIGIBLE);
  return { target: target / weight, causes };
}

/** Rekent één speldag tevredenheid door. Wijzigt het land (een kopie in simulateDay). */
export function updateSatisfaction(country: Country): SatisfactionReport {
  const groups = {} as Record<GroupId, GroupSatisfactionReport>;

  for (const group of GROUP_IDS) {
    const before = countryGroupSatisfaction(country, group);
    const { target, causes } = countrySatisfactionTarget(country, group);

    for (const region of country.regions) {
      const g = region.groups[group];
      const regional = satisfactionTarget(country, region, group).target;
      g.satisfaction = clamp(g.satisfaction + SATISFACTION_ADJUSTMENT * (regional - g.satisfaction));
    }

    groups[group] = { before, after: countryGroupSatisfaction(country, group), target, causes };
  }

  return { countryId: country.id, groups };
}

function clamp(x: number): number {
  return Math.min(SATISFACTION_MAX, Math.max(SATISFACTION_MIN, x));
}
