// Namen van belastingen en uitgavenposten, zoals de speler ze ziet.

import type { SpendingId, TaxId } from '../sim/types';

export interface TaxInfo {
  name: string;
  /** Uitleg bij de waarde van de schuifregelaar. */
  unit: string;
  /** Stapgrootte van de schuifregelaar. */
  step: number;
}

export const TAX_INFO: Record<TaxId, TaxInfo> = {
  income: { name: 'Inkomstenbelasting', unit: 'van het inkomen', step: 0.001 },
  socialPremiums: { name: 'Sociale premies', unit: 'van de loonsom (werkgevers)', step: 0.001 },
  corporate: { name: 'Winstbelasting', unit: 'van de winst', step: 0.001 },
  vat: { name: 'Btw', unit: 'op consumptie', step: 0.001 },
  wealth: { name: 'Vermogensbelasting', unit: 'van het vermogen per jaar', step: 0.0005 },
  excise: { name: 'Accijnzen', unit: 'van het niveau bij de start', step: 0.01 },
  inheritance: { name: 'Erfbelasting', unit: 'van de erfenis', step: 0.005 },
};

export const SPENDING_INFO: Record<SpendingId, { name: string }> = {
  benefits: { name: 'Uitkeringen' },
  statePension: { name: 'AOW' },
  studentFinance: { name: 'Studiefinanciering' },
  healthcare: { name: 'Zorg' },
  education: { name: 'Onderwijs' },
  infrastructure: { name: 'Infrastructuur' },
  police: { name: 'Politie' },
  civilServiceWages: { name: 'Ambtenarensalarissen' },
};

/** Stapgrootte van de uitgavenregelaars: € 0,1 mld. */
export const SPENDING_STEP = 100_000_000;
