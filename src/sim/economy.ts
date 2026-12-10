// De economie van een land over één speldag: groei, werkloosheid, inflatie en
// rente. Elke verandering wordt opgesplitst in oorzaken, zodat de speler ziet
// waaróm iets veranderde.

import { countryGdp, countryUnemploymentRate, labourForce } from './aggregate';
import {
  DEBT_GROWTH_EFFECT,
  DEBT_RISK_PREMIUM,
  DEBT_THRESHOLD,
  EXCISE_PASS_THROUGH,
  INFLATION_ANCHOR,
  INFLATION_DEMAND_EFFECT,
  INFLATION_MAX,
  INFLATION_MIN,
  INFLATION_REVERSION,
  MAX_GROWTH_EFFECT_PER_LEVER,
  OKUN_COEFFICIENT,
  REFINANCING_SHARE,
  SPENDING_GROWTH_EFFECT,
  TAX_GROWTH_EFFECT,
  TREND_GROWTH,
  UNREST_MAX_GROWTH_EFFECT,
  UNREST_THRESHOLD,
  UNEMPLOYMENT_MAX,
  UNEMPLOYMENT_MIN,
  UNEMPLOYMENT_REVERSION,
  VAT_PASS_THROUGH,
  YEARS_PER_GAME_DAY,
} from './balance';
import { lawGrowthCauses } from './laws';
import type { Cause, EconomyReport } from './report';
import { SPENDING_IDS, TAX_IDS } from './types';
import type { Country, Policy } from './types';

/** Effect dat geleidelijk afvlakt naar ±cap: meer helpt (of schaadt) steeds minder. */
export function softCap(x: number, cap: number): number {
  return cap * Math.tanh(x / cap);
}

/** Kleinere bijdragen zijn rekenruis (afronding van kommagetallen) en tellen niet als oorzaak. */
const NEGLIGIBLE = 1e-9;

function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}

function total(causes: readonly Cause[]): number {
  return causes.reduce((sum, c) => sum + c.value, 0);
}

/** Schuld boven dit niveau remt de groei en verhoogt de rente: 60%, of de schuld bij de start. */
export function debtThreshold(country: Country): number {
  return Math.max(DEBT_THRESHOLD, country.economy.reference.debtRatio);
}

/**
 * De landelijke groei per jaar die het huidige beleid oplevert, opgesplitst in
 * oorzaken. Regio's met opgeleverde projecten groeien daar bovenop harder.
 * `extra` zijn oorzaken van vandaag, zoals een staking.
 */
export function growthCauses(country: Country, extra: readonly Cause[] = []): Cause[] {
  const { economy, policy } = country;
  const gdp = countryGdp(country);
  const causes: Cause[] = [{ kind: 'trend', value: TREND_GROWTH }];

  for (const tax of TAX_IDS) {
    const deviation = policy.taxes[tax] - economy.reference.taxes[tax];
    const value = softCap(TAX_GROWTH_EFFECT[tax] * deviation, MAX_GROWTH_EFFECT_PER_LEVER);
    if (Math.abs(value) > NEGLIGIBLE) causes.push({ kind: 'tax', tax, value });
  }

  for (const category of SPENDING_IDS) {
    const deviation =
      policy.spending[category] / gdp - economy.reference.spendingShares[category];
    const value = softCap(
      SPENDING_GROWTH_EFFECT[category] * deviation,
      MAX_GROWTH_EFFECT_PER_LEVER,
    );
    if (Math.abs(value) > NEGLIGIBLE) causes.push({ kind: 'spending', category, value });
  }

  const excessDebt = Math.max(0, economy.debt / gdp - debtThreshold(country));
  if (excessDebt > 0) causes.push({ kind: 'debt', value: DEBT_GROWTH_EFFECT * excessDebt });

  const pop = country.politics.popularity;
  if (pop < UNREST_THRESHOLD) {
    const value = UNREST_MAX_GROWTH_EFFECT * ((UNREST_THRESHOLD - pop) / UNREST_THRESHOLD);
    causes.push({ kind: 'unrest', value });
  }

  return [...causes, ...lawGrowthCauses(country), ...extra];
}

/**
 * Rekent één speldag economie door. Wijzigt het land (een kopie in simulateDay).
 * `policyBefore` is het beleid van vóór de besluiten van vandaag; nodig om de
 * prijsschok van een btw- of accijnswijziging te bepalen.
 */
export function updateEconomy(
  country: Country,
  policyBefore: Policy,
  extra: readonly Cause[] = [],
): EconomyReport {
  const { economy } = country;
  const gdpBefore = countryGdp(country);
  const unemploymentBefore = countryUnemploymentRate(country);
  const inflationBefore = economy.inflation;
  const interestRateBefore = economy.interestRate;

  // Groei: landelijk gelijk, plus de bonus van opgeleverde projecten per regio.
  const causes = growthCauses(country, extra);
  const nationalGrowth = total(causes);

  // Werkloosheid per regio: Okun plus langzaam terug naar het natuurlijke niveau.
  let weight = 0;
  let okunSum = 0;
  let reversionSum = 0;
  let bonusSum = 0;
  for (const region of country.regions) {
    const e = region.economy;
    bonusSum += e.growthBonus * e.gdp;
    const regionalGap = nationalGrowth + e.growthBonus - TREND_GROWTH;
    const okun = -OKUN_COEFFICIENT * regionalGap * YEARS_PER_GAME_DAY;
    const reversion = UNEMPLOYMENT_REVERSION * (e.naturalUnemploymentRate - e.unemploymentRate);
    const w = labourForce(region);
    weight += w;
    okunSum += okun * w;
    reversionSum += reversion * w;
    e.unemploymentRate = clamp(
      e.unemploymentRate + okun + reversion,
      UNEMPLOYMENT_MIN,
      UNEMPLOYMENT_MAX,
    );
    e.gdp *= (1 + nationalGrowth + e.growthBonus) ** YEARS_PER_GAME_DAY;
  }
  if (bonusSum > 0) causes.push({ kind: 'projects', value: bonusSum / gdpBefore });
  const growthRate = total(causes);
  const gap = growthRate - TREND_GROWTH;
  const gdpFactor = countryGdp(country) / gdpBefore;
  const unemploymentCauses = nonZero([
    { kind: 'growthGap', value: weight > 0 ? okunSum / weight : 0 },
    { kind: 'reversion', value: weight > 0 ? reversionSum / weight : 0 },
  ]);

  // Inflatie: terug naar het doel, plus vraag en prijsschokken.
  const inflationCauses = nonZero([
    { kind: 'reversion', value: INFLATION_REVERSION * (INFLATION_ANCHOR - inflationBefore) },
    { kind: 'growthGap', value: INFLATION_DEMAND_EFFECT * gap },
    {
      kind: 'vatChange',
      value: VAT_PASS_THROUGH * (country.policy.taxes.vat - policyBefore.taxes.vat),
    },
    {
      kind: 'exciseChange',
      value: EXCISE_PASS_THROUGH * (country.policy.taxes.excise - policyBefore.taxes.excise),
    },
  ]);
  economy.inflation = clamp(
    inflationBefore + total(inflationCauses),
    INFLATION_MIN,
    INFLATION_MAX,
  );

  // Indexatie: de uitgaven en de vaste posten groeien mee met de economie, zodat
  // ongewijzigd beleid ook echt ongewijzigd blijft als aandeel van het bbp.
  for (const category of SPENDING_IDS) country.policy.spending[category] *= gdpFactor;
  economy.otherRevenue *= gdpFactor;
  economy.otherSpending *= gdpFactor;

  // Rente: een deel van de schuld wordt hergefinancierd tegen de marktrente.
  const excessDebt = Math.max(0, economy.debt / gdpBefore - debtThreshold(country));
  const marketRate = economy.reference.interestRate + DEBT_RISK_PREMIUM * excessDebt;
  economy.interestRate += REFINANCING_SHARE * (marketRate - economy.interestRate);
  economy.growthRate = growthRate;

  return {
    countryId: country.id,
    gdpBefore,
    gdpAfter: countryGdp(country),
    growthRate,
    growthCauses: causes,
    unemploymentBefore,
    unemploymentAfter: countryUnemploymentRate(country),
    unemploymentCauses,
    inflationBefore,
    inflationAfter: economy.inflation,
    inflationCauses,
    interestRateBefore,
    interestRateAfter: economy.interestRate,
  };
}

function nonZero(causes: Cause[]): Cause[] {
  return causes.filter((c) => Math.abs(c.value) > NEGLIGIBLE);
}
