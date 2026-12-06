// Startdata voor Nederland: de 12 provincies. Peiljaar: 2023.
//
// Bronnen:
// - population: CBS StatLine, "Bevolking op 1 januari" per provincie, 1 januari 2023
//   (totaal Nederland: 17.811.291).
// - childShare: aandeel 0-17-jarigen per provincie, afgerond naar CBS StatLine
//   (bevolking naar leeftijd en regio, 2023). Landelijk ongeveer 19%.
// - gdp: bbp per provincie in lopende prijzen, afgerond op miljarden euro's, op basis
//   van CBS Regionale rekeningen 2023. Totaal ongeveer € 1.040 mld (landelijk bbp
//   2023: ruim € 1.030 mld).
// - unemploymentRate: werkloosheid per provincie 2023, afgerond, CBS StatLine
//   (arbeidsdeelname; regionale indeling). Landelijk 3,6%.
// - groupShares: SCHATTING van de verdeling van volwassenen over de vijf groepen.
//   Landelijk uitgangspunt: ~3,4 mln AOW'ers (SVB), ~0,7 mln studenten met
//   studiefinanciering (DUO), ~1,4 mln mensen met een uitkering als hoofdinkomen
//   (bijstand, WW, arbeidsongeschiktheid; CBS), ~1,5 mln zelfstandigen (CBS); de rest
//   heeft loon als hoofdinkomen. Per provincie bijgesteld naar vergrijzing,
//   studentensteden en bijstandsdichtheid. Deze cijfers zijn bewust grof.
//
// Let op: de afgeronde cijfers zijn uit bekende CBS-publicaties overgenomen en niet
// rechtstreeks uit de database gehaald. Controleer ze tegen StatLine bij twijfel.

import type { GroupId } from '../sim/types';

export interface ProvinceData {
  id: string;
  name: string;
  population: number;
  /** Fractie minderjarigen van de totale bevolking. */
  childShare: number;
  /** Fracties van de volwassenen per groep; telt op tot 1. */
  groupShares: Record<GroupId, number>;
  /** Bbp in euro per jaar. */
  gdp: number;
  unemploymentRate: number;
}

const MLD = 1_000_000_000;

function shares(
  poor: number,
  middle: number,
  entrepreneurs: number,
  elderly: number,
  students: number,
): Record<GroupId, number> {
  return { poor, middle, entrepreneurs, elderly, students };
}

export const NL_PROVINCES: readonly ProvinceData[] = [
  {
    id: 'groningen',
    name: 'Groningen',
    population: 596_075,
    childShare: 0.165,
    groupShares: shares(0.11, 0.49, 0.08, 0.23, 0.09),
    gdp: 31 * MLD,
    unemploymentRate: 0.043,
  },
  {
    id: 'fryslan',
    name: 'Fryslân',
    population: 659_551,
    childShare: 0.195,
    groupShares: shares(0.09, 0.52, 0.1, 0.26, 0.03),
    gdp: 27 * MLD,
    unemploymentRate: 0.034,
  },
  {
    id: 'drenthe',
    name: 'Drenthe',
    population: 502_051,
    childShare: 0.185,
    groupShares: shares(0.09, 0.5, 0.1, 0.28, 0.03),
    gdp: 19 * MLD,
    unemploymentRate: 0.035,
  },
  {
    id: 'overijssel',
    name: 'Overijssel',
    population: 1_184_333,
    childShare: 0.205,
    groupShares: shares(0.08, 0.54, 0.1, 0.24, 0.04),
    gdp: 56 * MLD,
    unemploymentRate: 0.032,
  },
  {
    id: 'flevoland',
    name: 'Flevoland',
    population: 444_701,
    childShare: 0.23,
    groupShares: shares(0.11, 0.58, 0.1, 0.18, 0.03),
    gdp: 18 * MLD,
    unemploymentRate: 0.042,
  },
  {
    id: 'gelderland',
    name: 'Gelderland',
    population: 2_133_708,
    childShare: 0.195,
    groupShares: shares(0.08, 0.53, 0.11, 0.24, 0.04),
    gdp: 102 * MLD,
    unemploymentRate: 0.033,
  },
  {
    id: 'utrecht',
    name: 'Utrecht',
    population: 1_387_643,
    childShare: 0.21,
    groupShares: shares(0.07, 0.54, 0.12, 0.19, 0.08),
    gdp: 95 * MLD,
    unemploymentRate: 0.033,
  },
  {
    id: 'noord-holland',
    name: 'Noord-Holland',
    population: 2_952_622,
    childShare: 0.188,
    groupShares: shares(0.09, 0.54, 0.12, 0.2, 0.05),
    gdp: 245 * MLD,
    unemploymentRate: 0.037,
  },
  {
    id: 'zuid-holland',
    name: 'Zuid-Holland',
    population: 3_804_906,
    childShare: 0.195,
    groupShares: shares(0.1, 0.53, 0.09, 0.22, 0.06),
    gdp: 220 * MLD,
    unemploymentRate: 0.039,
  },
  {
    id: 'zeeland',
    name: 'Zeeland',
    population: 391_124,
    childShare: 0.18,
    groupShares: shares(0.08, 0.5, 0.1, 0.29, 0.03),
    gdp: 19 * MLD,
    unemploymentRate: 0.029,
  },
  {
    id: 'noord-brabant',
    name: 'Noord-Brabant',
    population: 2_626_210,
    childShare: 0.188,
    groupShares: shares(0.08, 0.54, 0.1, 0.24, 0.04),
    gdp: 153 * MLD,
    unemploymentRate: 0.033,
  },
  {
    id: 'limburg',
    name: 'Limburg',
    population: 1_128_367,
    childShare: 0.163,
    groupShares: shares(0.11, 0.48, 0.09, 0.28, 0.04),
    gdp: 55 * MLD,
    unemploymentRate: 0.037,
  },
];

/** Landelijke cijfers, peiljaar 2023. */
export const NL_NATIONAL = {
  // CBS: consumentenprijsindex 2023 (jaargemiddelde) +3,8%.
  inflation: 0.038,
  // CBS: overheidsschuld (EMU-schuld) eind 2023 ongeveer € 481 mld (circa 46,5% bbp).
  debt: 481 * MLD,
};
