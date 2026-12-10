// Begrotingscijfers van Nederland, peiljaar 2023. Bedragen in euro per jaar.
//
// Bronnen (afgerond, uit bekende publicaties; niet rechtstreeks uit een database):
// - Belastingopbrengsten: Financieel Jaarverslag van het Rijk 2023 en CBS
//   (belastingen en premies). Gebruikt om de grondslag per belasting te ijken.
// - Rente: rentelasten van ongeveer € 7 mld op een schuld van € 481 mld.
// - otherRevenue en otherSpending zijn SCHATTINGEN: alles wat (nog) geen eigen
//   schuifregelaar heeft. Ze zijn zo gekozen dat het begrotingstekort bij de start
//   rond de 0,3% van het bbp ligt, zoals in 2023 (CBS: EMU-saldo -0,3%).

import type { TaxId } from '../sim/types';

const MLD = 1_000_000_000;

/** Opbrengst per belasting in 2023, bij de tarieven uit netherlandsPolicy.ts. */
export const NL_TAX_REVENUE: Record<TaxId, number> = {
  // Loon- en inkomstenbelasting inclusief premies volksverzekeringen.
  income: 135 * MLD,
  // Premies werknemersverzekeringen en inkomensafhankelijke bijdrage Zvw.
  socialPremiums: 75 * MLD,
  corporate: 39 * MLD,
  vat: 70 * MLD,
  wealth: 5 * MLD,
  // Accijnzen op brandstof, tabak en alcohol.
  excise: 13 * MLD,
  inheritance: 2.5 * MLD,
};

export const NL_BUDGET = {
  interestRate: 0.015,
  // Overige belastingen (dividend, energie, auto's, gemeentelijke heffingen) en
  // niet-belastingontvangsten.
  otherRevenue: 118 * MLD,
  // Defensie, gemeentefonds, EU-afdrachten, toeslagen buiten de uitkeringen,
  // overige ministeries enzovoort.
  otherSpending: 173 * MLD,
};
