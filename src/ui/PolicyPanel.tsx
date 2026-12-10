// Schuifregelaars voor belastingen en uitgaven. Ze wijzigen de state niet zelf:
// elke verschuiving wordt een Action die pas bij "Volgende dag" wordt verwerkt.

import { NL_POLICY } from '../data/netherlandsPolicy';
import { SPENDING_INFO, SPENDING_STEP, TAX_INFO } from '../data/policyLabels';
import type { Action } from '../sim/actions';
import { TAX_LIMITS } from '../sim/balance';
import type { Budget } from '../sim/budget';
import { maxSpending } from '../sim/simulateDay';
import { SPENDING_IDS, TAX_IDS } from '../sim/types';
import type { Country } from '../sim/types';
import { formatEuro, formatPercent } from './format';
import { cell, left, table } from './styles';

interface Props {
  country: Country;
  pending: readonly Action[];
  /** Begroting met de klaargezette besluiten erin. */
  draftBudget: Budget;
  onChange: (action: Action) => void;
}

export function PolicyPanel({ country, pending, draftBudget, onChange }: Props) {
  const { policy } = country;

  const draftTax = (tax: (typeof TAX_IDS)[number]) =>
    pending.find((a) => a.type === 'setTaxRate' && a.tax === tax)?.value ?? policy.taxes[tax];
  const draftSpending = (category: (typeof SPENDING_IDS)[number]) =>
    pending.find((a) => a.type === 'setSpending' && a.category === category)?.value ??
    policy.spending[category];

  return (
    <>
      <h2>Belastingen</h2>
      <table style={table}>
        <tbody>
          {TAX_IDS.map((tax) => {
            const info = TAX_INFO[tax];
            const value = draftTax(tax);
            return (
              <tr key={tax}>
                <td style={left}>{info.name}</td>
                <td style={left}>
                  <input
                    type="range"
                    aria-label={info.name}
                    min={TAX_LIMITS[tax].min}
                    max={TAX_LIMITS[tax].max}
                    step={info.step}
                    value={value}
                    onChange={(e) =>
                      onChange({
                        type: 'setTaxRate',
                        countryId: country.id,
                        tax,
                        value: Number(e.target.value),
                      })
                    }
                  />
                </td>
                <td style={cell}>
                  <Changed now={policy.taxes[tax]} draft={value}>
                    {formatPercent(value)}
                  </Changed>
                </td>
                <td style={left}>{info.unit}</td>
                <td style={cell}>{formatEuro(draftBudget.taxRevenue[tax])} per jaar</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Uitgaven per jaar</h2>
      <table style={table}>
        <tbody>
          {SPENDING_IDS.map((category) => {
            const value = draftSpending(category);
            // Voorlopig: de regelaar loopt tot het dubbele van de startwaarde.
            const max = Math.min(
              Math.max(2 * NL_POLICY.spending[category], value),
              maxSpending(country),
            );
            return (
              <tr key={category}>
                <td style={left}>{SPENDING_INFO[category].name}</td>
                <td style={left}>
                  <input
                    type="range"
                    aria-label={SPENDING_INFO[category].name}
                    min={0}
                    max={max}
                    step={SPENDING_STEP}
                    value={value}
                    onChange={(e) =>
                      onChange({
                        type: 'setSpending',
                        countryId: country.id,
                        category,
                        value: Number(e.target.value),
                      })
                    }
                  />
                </td>
                <td style={cell}>
                  <Changed now={policy.spending[category]} draft={value}>
                    {formatEuro(value)}
                  </Changed>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

/** Maakt een gewijzigde (nog niet doorgevoerde) waarde vet. */
function Changed({ now, draft, children }: { now: number; draft: number; children: string }) {
  return now === draft ? <>{children}</> : <strong>{children}</strong>;
}
