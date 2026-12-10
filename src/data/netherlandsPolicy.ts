// Startbeleid van Nederland: belastingtarieven en uitgaven. Peiljaar: 2023.
//
// Bronnen (afgerond, uit bekende publicaties; niet rechtstreeks uit een database):
// - Tarieven: Belastingdienst, tarieven 2023.
// - Uitgaven: Rijksoverheid, Miljoenennota 2023 / Financieel Jaarverslag van het Rijk 2023.
// Waar "schatting" staat, is het getal een vereenvoudiging voor het spel.

import type { Policy } from '../sim/types';

const MLD = 1_000_000_000;

export const NL_POLICY: Policy = {
  taxes: {
    // Box 1, eerste schijf 2023: 36,93% (incl. premies volksverzekeringen).
    // Het toptarief van 49,5% zit nog niet in het spel.
    income: 0.3693,
    // Schatting: werkgeverspremies WW, WIA, Whk, Zvw en Ufo samen ongeveer 18% van het loon.
    socialPremiums: 0.18,
    // Vennootschapsbelasting 2023, hoge tarief: 25,8% (19% tot € 200.000 winst).
    corporate: 0.258,
    // Btw, algemeen tarief: 21% (verlaagd tarief 9% zit nog niet in het spel).
    vat: 0.21,
    // Schatting: box 3 (32% over een fictief rendement) komt neer op ongeveer
    // 1,2% van het belaste vermogen per jaar.
    wealth: 0.012,
    // Accijnzen als niveau: 1 = het niveau van 2023.
    excise: 1,
    // Erfbelasting partner en kinderen: 10% tot ruim € 150.000, daarboven 20%.
    inheritance: 0.2,
  },
  spending: {
    // Sociale zekerheid exclusief AOW (bijstand, WW, arbeidsongeschiktheid, toeslagen).
    benefits: 45 * MLD,
    statePension: 49 * MLD,
    studentFinance: 5 * MLD,
    healthcare: 103 * MLD,
    // Onderwijs exclusief studiefinanciering.
    education: 47 * MLD,
    // Infrastructuur en Mobiliteitsfonds.
    infrastructure: 12 * MLD,
    police: 7 * MLD,
    // Schatting: loonsom van de rijksoverheid (ministeries en uitvoeringsorganisaties).
    civilServiceWages: 12 * MLD,
  },
};
