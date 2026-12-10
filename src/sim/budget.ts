// De begroting van een land: inkomsten, uitgaven en saldo, in euro per jaar.
// Puur: leest alleen uit het land.

import { countryGdp } from './aggregate';
import { projectSpending } from './projects';
import { SPENDING_IDS, TAX_IDS } from './types';
import type { Country, SpendingId, TaxId } from './types';

export interface Budget {
  taxRevenue: Record<TaxId, number>;
  otherRevenue: number;
  spending: Record<SpendingId, number>;
  otherSpending: number;
  /** Grote projecten in aanbouw. */
  projects: number;
  /** Rente op de staatsschuld. */
  interest: number;
  totalRevenue: number;
  /** Alle uitgaven, inclusief rente. */
  totalSpending: number;
  /** Inkomsten min uitgaven. Negatief is een tekort. */
  balance: number;
}

export function computeBudget(country: Country): Budget {
  const { economy, policy } = country;
  const gdp = countryGdp(country);

  const taxRevenue = {} as Record<TaxId, number>;
  for (const tax of TAX_IDS) {
    taxRevenue[tax] = policy.taxes[tax] * economy.taxBaseShares[tax] * gdp;
  }
  const spending = { ...policy.spending };
  const interest = economy.debt * economy.interestRate;
  const projects = projectSpending(country);

  const totalRevenue = sum(TAX_IDS.map((t) => taxRevenue[t])) + economy.otherRevenue;
  const totalSpending =
    sum(SPENDING_IDS.map((s) => spending[s])) + economy.otherSpending + projects + interest;

  return {
    taxRevenue,
    otherRevenue: economy.otherRevenue,
    spending,
    otherSpending: economy.otherSpending,
    projects,
    interest,
    totalRevenue,
    totalSpending,
    balance: totalRevenue - totalSpending,
  };
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}
