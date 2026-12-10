// Alle spelgetallen op één plek, zodat het balanceren makkelijk is.

import type { GroupId, GroupWishes, SpendingId, TaxId, Wish } from './types';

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

/** Deel van het verschil met de doeltevredenheid dat per speldag wordt ingelopen. */
export const SATISFACTION_ADJUSTMENT = 0.15;

/** Eén wens kan de doeltevredenheid hooguit zoveel punten veranderen (afvlakkend). */
export const MAX_SATISFACTION_EFFECT_PER_WISH = 20;

const tax = (t: TaxId, weight: number): Wish => ({ factor: { kind: 'tax', tax: t }, weight });
const spend = (category: SpendingId, weight: number): Wish => ({
  factor: { kind: 'spending', category },
  weight,
});
const econ = (kind: 'inflation' | 'unemployment' | 'growth', weight: number): Wish => ({
  factor: { kind },
  weight,
});

/**
 * Wensen van de groepen bij de start. Gewichten in tevredenheidspunten per eenheid
 * afwijking (zie WishFactor in types.ts). Voorbeelden:
 * - tax('vat', -1.5): btw 1 procentpunt hoger kost 1,5 punt.
 * - spend('benefits', 0.6): 10% hogere uitkeringen levert 6 punten op.
 * - econ('inflation', -3): 1 procentpunt inflatie boven 2% kost 3 punten.
 */
export const START_WISHES: Record<GroupId, GroupWishes> = {
  poor: {
    base: START_SATISFACTION.poor,
    wishes: [
      spend('benefits', 0.6),
      spend('healthcare', 0.2),
      tax('vat', -1.5),
      tax('excise', -0.1),
      econ('inflation', -3),
      econ('unemployment', -3),
      econ('growth', 0.5),
    ],
  },
  middle: {
    base: START_SATISFACTION.middle,
    wishes: [
      tax('income', -1.5),
      tax('vat', -1),
      tax('excise', -0.05),
      spend('healthcare', 0.2),
      spend('education', 0.15),
      spend('infrastructure', 0.1),
      spend('police', 0.05),
      econ('inflation', -2),
      econ('unemployment', -3),
      econ('growth', 1),
    ],
  },
  entrepreneurs: {
    base: START_SATISFACTION.entrepreneurs,
    wishes: [
      tax('corporate', -1.5),
      tax('wealth', -8),
      tax('socialPremiums', -1),
      tax('inheritance', -0.3),
      tax('income', -0.5),
      spend('infrastructure', 0.15),
      spend('police', 0.05),
      econ('inflation', -1),
      econ('unemployment', -1),
      econ('growth', 3),
    ],
  },
  elderly: {
    base: START_SATISFACTION.elderly,
    wishes: [
      spend('statePension', 0.6),
      spend('healthcare', 0.3),
      spend('police', 0.05),
      tax('inheritance', -0.3),
      tax('wealth', -3),
      tax('income', -0.5),
      tax('vat', -0.5),
      econ('inflation', -3),
      econ('unemployment', -0.5),
    ],
  },
  students: {
    base: START_SATISFACTION.students,
    wishes: [
      spend('studentFinance', 0.6),
      spend('education', 0.2),
      tax('vat', -0.5),
      tax('excise', -0.05),
      econ('inflation', -1.5),
      econ('unemployment', -2),
      econ('growth', 0.5),
    ],
  },
};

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

/**
 * Boven deze staatsschuld (fractie van het bbp), of boven de schuld bij de start
 * als die hoger was, remt de schuld de groei...
 */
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

// ---------------------------------------------------------------------------
// Politiek: populariteit, bureaucratie en politiek vermogen.
// ---------------------------------------------------------------------------

export const START_BUREAUCRACY = 55;

/** Dagbudget politiek vermogen: minimaal dit, ook bij 0% populariteit... */
export const CAPITAL_MIN = 10;
/** ...en dit bij 100% populariteit. */
export const CAPITAL_MAX = 100;

/** Kosten per procentpunt belastingwijziging. */
export const TAX_CHANGE_COST = 3;
/** Kosten per procent wijziging van een uitgavenpost. */
export const SPENDING_CHANGE_COST = 0.6;
/** Elk punt dat de gemiddelde doeltevredenheid daalt, maakt een besluit zoveel duurder (fractie). */
export const OPINION_COST_FACTOR = 0.15;
export const OPINION_COST_MIN = 0.5;
export const OPINION_COST_MAX = 3;

/** Kosten en effect van regels schrappen / extra controles. */
export const BUREAUCRACY_ACTION = {
  down: { cost: 30, change: -5 },
  up: { cost: 15, change: 5 },
};
/** Bureaucratie groeit vanzelf, en door elk nieuw besluit. */
export const BUREAUCRACY_CREEP = 0.1;
export const BUREAUCRACY_PER_DECISION = 0.3;
/** Effect van ambtenarensalarissen: 10% lager geeft per speldag +0,3 bureaucratie. */
export const BUREAUCRACY_WAGE_EFFECT = -0.03;

/** Onder deze bureaucratie gaan er dingen mis (fouten, schandalen, vertraging)... */
export const BUREAUCRACY_LOW = 35;
/** ...en boven deze wordt het land star (mensen vallen tussen wal en schip). */
export const BUREAUCRACY_HIGH = 70;
/** Kans per speldag op een incident bij de uiterste bureaucratie (0 of 100). */
export const INCIDENT_MAX_CHANCE = 0.3;

/** Onder deze populariteit wordt er gestaakt en geprotesteerd. */
export const UNREST_THRESHOLD = 35;
/** Groeiverlies per jaar bij 0% populariteit. */
export const UNREST_MAX_GROWTH_EFFECT = -0.03;
/** Kans per speldag op een staking bij 0% populariteit. */
export const STRIKE_MAX_CHANCE = 0.5;
/** Groeiverlies (per jaar) in de maand van een staking. */
export const STRIKE_GROWTH_EFFECT = -0.03;
/** Onder deze populariteit vertrekken ondernemers en studenten naar het buitenland. */
export const BRAIN_DRAIN_THRESHOLD = 15;
/** Deel dat per speldag vertrekt bij 0% populariteit. */
export const BRAIN_DRAIN_MAX = 0.003;

/** Incidenten. */
export const TAX_ERROR_SHARE = 0.03; // deel van een maand belastinginkomsten
export const SCANDAL_SATISFACTION = -3;
export const CRACKS_SATISFACTION = -3; // armen en ouderen
export const PROJECT_DELAY_MONTHS = 2;

// ---------------------------------------------------------------------------
// Wetten, steden, groepen, diplomatie en migratie.
// ---------------------------------------------------------------------------

/** Kosten van een wet: elke stap verder van de publieke opinie maakt hem zoveel duurder. */
export const LAW_OPINION_COST = 0.8;
export const LAW_OPINION_COST_MIN = 0.4;
export const LAW_OPINION_COST_MAX = 3;
/** Deel van het verschil tussen opinie en wet dat per speldag verdwijnt (gewenning). */
export const LAW_OPINION_DRIFT = 0.02;

/** Steden groeien zoveel per jaar als de regio op de trend groeit (verstedelijking)... */
export const CITY_BASE_GROWTH = 0.005;
/** ...plus zoveel keer de extra groei van de regio boven de trend. */
export const CITY_GROWTH_FACTOR = 1.5;
/** Steden samen kunnen niet meer dan dit deel van de regio bevatten. */
export const CITY_MAX_SHARE = 0.9;

/** Deel van het verschil met de doelverdeling van groepen dat per speldag wordt ingelopen. */
export const MOBILITY_RATE = 0.03;

/** Kosten van een poging de relatie met een land te verbeteren. */
export const RELATIONS_ACTION_COST = 10;
/** Zoveel punten gaat de relatie omhoog: hoe zij over ons denken, en wij over hen. */
export const RELATIONS_IMPROVE_THEM = 6;
export const RELATIONS_IMPROVE_US = 3;
/** Kosten van sancties instellen of opheffen. */
export const SANCTIONS_COST = 20;
/** Zoveel punten zakt de relatie bij sancties (en stijgt die weer bij opheffen). */
export const SANCTIONS_RELATIONS = -30;
export const SANCTIONS_LIFTED_RELATIONS = 15;
/** Groeiverlies per jaar als een land door (vrijwel) iedereen wordt gesanctioneerd. */
export const SANCTION_TARGET_EFFECT = -0.04;
/** Groeiverlies per jaar voor wie een even groot land sanctioneert. */
export const SANCTION_ACTOR_EFFECT = -0.004;
/** Deel van het verschil met de normale relatie dat per speldag verdwijnt. */
export const RELATIONS_DRIFT = 0.02;
/** Basisrelatie en de extra's voor EU, NAVO en buren (hoofdsteden < 1000 km). */
export const RELATIONS_BASE = 10;
export const RELATIONS_EU = 25;
export const RELATIONS_NATO = 10;
export const RELATIONS_NEIGHBOUR = 10;
export const RELATIONS_HOSTILE = -50;

/** Migratie per speldag: deel van de volwassenen per punt aantrekkelijkheidsverschil. */
export const MIGRATION_RATE = 0.0004;
/** Onder dit verschil in aantrekkelijkheid (0-1) verhuist er niemand. */
export const MIGRATION_THRESHOLD = 0.05;
/** Hooguit dit deel van de volwassenen vertrekt per speldag... */
export const MIGRATION_MAX_SHARE = 0.002;
/** ...en een land neemt per speldag hooguit dit deel van zijn volwassenen op. */
export const MIGRATION_MAX_INFLOW = 0.0008;
/** Boven deze afstand (km) tussen hoofdsteden is er geen migratie meer. */
export const MIGRATION_MAX_DISTANCE = 2500;
/** Factoren per optie van de wet Grenzen (vertrek) en Immigratie (aankomst). */
export const BORDER_FACTOR = [1, 0.6, 0.15];
export const IMMIGRATION_FACTOR = [0.3, 0.7, 1];
