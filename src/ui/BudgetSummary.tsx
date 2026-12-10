// Samenvatting van de begroting: nu, en na de klaargezette besluiten.

import { countryGdp } from '../sim/aggregate';
import { YEARS_PER_GAME_DAY } from '../sim/balance';
import type { Budget } from '../sim/budget';
import type { Country } from '../sim/types';
import { formatEuro, formatEuroChange, formatPercent } from './format';
import { cell, left, table } from './styles';

interface Props {
  country: Country;
  current: Budget;
  /** Alleen meegeven als er besluiten klaarstaan. */
  draft?: Budget;
}

export function BudgetSummary({ country, current, draft }: Props) {
  const gdp = countryGdp(country);
  const columns = draft ? [current, draft] : [current];

  const rows: Array<[string, (b: Budget) => string]> = [
    ['Inkomsten', (b) => formatEuro(b.totalRevenue)],
    ['Uitgaven', (b) => formatEuro(b.totalSpending - b.interest)],
    ['Rente op de staatsschuld', (b) => formatEuro(b.interest)],
    ['Saldo per jaar', (b) => formatEuroChange(b.balance)],
    ['Saldo in % van het bbp', (b) => formatPercent(b.balance / gdp)],
    ['Saldo per speldag', (b) => formatEuroChange(b.balance * YEARS_PER_GAME_DAY)],
  ];

  return (
    <>
      <h2>Begroting per jaar</h2>
      <table style={table}>
        <thead>
          <tr>
            <th style={left}></th>
            <th style={cell}>Nu</th>
            {draft && <th style={cell}>Na je besluiten</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, show]) => (
            <tr key={label}>
              <td style={left}>{label}</td>
              {columns.map((b, i) => (
                <td key={i} style={cell}>
                  {show(b)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ color: '#666' }}>
        Een negatief saldo is een tekort: dat komt elke speldag bij de staatsschuld. Overige
        inkomsten ({formatEuro(current.otherRevenue)}) en overige uitgaven (
        {formatEuro(current.otherSpending)}) zijn nog niet instelbaar.
      </p>
    </>
  );
}
