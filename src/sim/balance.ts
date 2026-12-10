// Alle spelgetallen op één plek, zodat het balanceren makkelijk is.

import type { GroupId, SpendingId, TaxId } from './types';

/** Hoeveel jaar er in het land verstrijkt per speldag: 1 speldag = 1 maand. */
export const YEARS_PER_GAME_DAY = 1 / 12;

/** Tevredenheid van elke groep bij de start van het spel (schaal 0-100). */
export const START_SATISFACTION: Record<GroupId, number> = {
  poor: 45,
  middle: 55,
  entrepreneurs: 55,
  elderly: 50,
  students: 50,
};

export const SATISFACTION_MIN = 0;
export const SATISFACTION_MAX = 100;

/** Toegestaan bereik per belasting (zie TaxId voor de betekenis van de waarde). */
export const TAX_LIMITS: Record<TaxId, { min: number; max: number }> = {
  income: { min: 0, max: 0.75 },
  socialPremiums: { min: 0, max: 0.5 },
  corporate: { min: 0, max: 0.6 },
  vat: { min: 0, max: 0.4 },
  wealth: { min: 0, max: 0.05 },
  excise: { min: 0, max: 3 },
  inheritance: { min: 0, max: 0.8 },
};

/** Eén uitgavenpost mag hooguit dit deel van het bbp zijn. */
export const SPENDING_MAX_SHARE_OF_GDP = 0.25;

// ---------------------------------------------------------------------------
// Economie. Groei, werkloosheid, inflatie en rente zijn fracties per jaar.
// ---------------------------------------------------------------------------

/** Groei van het bbp als het beleid gelijk blijft (CPB: ongeveer 1,5% per jaar). */
export const TREND_GROWTH = 0.015;

/**
 * Effect op de jaarlijkse groei per eenheid afwijking van het referentiebeleid.
 * Voorbeeld: inkomstenbelasting -0,04 betekent dat 10 procentpunt hoger
 * (0,10) de groei met 0,4 procentpunt verlaagt (0,004).
 */
export const TAX_GROWTH_EFFECT: Record<TaxId, number> = {
  income: -0.04,
  socialPremiums: -0.04,
  corporate: -0.05,
  vat: -0.03,
  wealth: -0.3, // 1 procentpunt hoger kost 0,3 procentpunt groei
  excise: -0.01, // 10% hoger niveau kost 0,01 procentpunt groei
  inheritance: -0.005,
};

/**
 * Effect op de jaarlijkse groei per procent van het bbp extra uitgaven.
 * Voorbeeld: infrastructuur 0,3 betekent dat 1% van het bbp extra (0,01) de
 * groei met 0,3 procentpunt verhoogt (0,003).
 */
export const SPENDING_GROWTH_EFFECT: Record<SpendingId, number> = {
  benefits: -0.05, // hogere uitkeringen maken werken iets minder aantrekkelijk
  statePension: 0,
  studentFinance: 0.1,
  healthcare: 0.05,
  education: 0.2,
  infrastructure: 0.3,
  police: 0.05,
  civilServiceWages: 0, // werkt later via de bureaucratie
};

/**
 * Eén belasting of uitgavenpost kan de groei hooguit zoveel veranderen. Het
 * effect loopt geleidelijk af naar dit maximum (meer helpt steeds minder).
 */
export const MAX_GROWTH_EFFECT_PER_LEVER = 0.01;

/** Boven deze staatsschuld (fractie van het bbp) remt de schuld de groei... */
export const DEBT_THRESHOLD = 0.6;
/** ...met zoveel groei per eenheid schuld boven de drempel (10%-punt: -0,2%-punt). */
export const DEBT_GROWTH_EFFECT = -0.02;

/** Wet van Okun: 1 procentpunt groei boven de trend verlaagt de werkloosheid na een jaar met 0,5 procentpunt. */
export const OKUN_COEFFICIENT = 0.5;
/** Deel van het verschil met de natuurlijke werkloosheid dat per speldag verdwijnt. */
export const UNEMPLOYMENT_REVERSION = 0.05;
export const UNEMPLOYMENT_MIN = 0.01;
export const UNEMPLOYMENT_MAX = 0.5;

/** Inflatie waar de economie naartoe beweegt (doel van de ECB). */
export const INFLATION_ANCHOR = 0.02;
/** Deel van het verschil met het inflatiedoel dat per speldag verdwijnt. */
export const INFLATION_REVERSION = 0.08;
/** Extra inflatie per speldag per eenheid groei boven de trend. */
export const INFLATION_DEMAND_EFFECT = 0.05;
/** Deel van een btw-verhoging dat direct als extra inflatie zichtbaar wordt. */
export const VAT_PASS_THROUGH = 0.7;
/** Extra inflatie per eenheid hoger accijnsniveau (100% hoger: +2 procentpunt). */
export const EXCISE_PASS_THROUGH = 0.02;
export const INFLATION_MIN = -0.05;
export const INFLATION_MAX = 0.5;

/** Rente die beleggers vragen bij een gezonde staatsschuld. */
export const BASE_INTEREST_RATE = 0.015;
/** Extra rente per eenheid schuld boven DEBT_THRESHOLD (10%-punt: +0,5%-punt). */
export const DEBT_RISK_PREMIUM = 0.05;
/** Deel van de schuld dat per speldag tegen de nieuwe rente wordt hergefinancierd (looptijd ~7 jaar). */
export const REFINANCING_SHARE = 1 / 84;
