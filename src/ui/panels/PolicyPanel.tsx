// Belastingen, uitgaven en bureaucratie. Elke verschuiving wordt een Action die
// pas bij "Volgende dag" wordt verwerkt; de kosten in politiek vermogen staan erbij.

import { SPENDING_INFO, SPENDING_STEP, TAX_INFO } from '../../data/policyLabels';
import type { Action } from '../../sim/actions';
import { maxSpending } from '../../sim/applyAction';
import { BUREAUCRACY_ACTION, TAX_LIMITS } from '../../sim/balance';
import type { Budget } from '../../sim/budget';
import { countryGdp } from '../../sim/aggregate';
import { SPENDING_IDS, TAX_IDS } from '../../sim/types';
import type { Country } from '../../sim/types';
import { formatEuro, formatPercent } from '../format';
import { findPending } from '../pendingActions';
import type { Plan } from '../plan';

interface Props {
  country: Country;
  pending: readonly Action[];
  plan: Plan;
  draftBudget: Budget;
  onChange: (action: Action) => void;
  onToggle: (action: Action) => void;
}

export function PolicyPanel({ country, pending, plan, draftBudget, onChange, onToggle }: Props) {
  const { policy } = country;
  const gdp = countryGdp(country);

  return (
    <>
      <h3>Belastingen</h3>
      <table className="t policy">
        <tbody>
          {TAX_IDS.map((tax) => {
            const action = findPending(pending, 'setTaxRate', (a) => a.tax === tax);
            const value = action?.value ?? policy.taxes[tax];
            return (
              <tr key={tax} title={TAX_INFO[tax].unit}>
                <td>{TAX_INFO[tax].name}</td>
                <td>
                  <input
                    type="range"
                    aria-label={TAX_INFO[tax].name}
                    min={TAX_LIMITS[tax].min}
                    max={TAX_LIMITS[tax].max}
                    step={TAX_INFO[tax].step}
                    value={value}
                    onChange={(e) =>
                      onChange({ type: 'setTaxRate', countryId: country.id, tax, value: Number(e.target.value) })
                    }
                  />
                </td>
                <td className={action ? 'changed' : ''}>{formatPercent(value)}</td>
                <td className="muted">{formatEuro(draftBudget.taxRevenue[tax])}</td>
                <Cost plan={plan} action={action} />
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Uitgaven per jaar</h3>
      <table className="t policy">
        <tbody>
          {SPENDING_IDS.map((category) => {
            const action = findPending(pending, 'setSpending', (a) => a.category === category);
            const value = action?.value ?? policy.spending[category];
            const reference = country.economy.reference.spendingShares[category] * gdp;
            const max = Math.min(Math.max(2 * reference, value * 1.25), maxSpending(country));
            return (
              <tr key={category}>
                <td>{SPENDING_INFO[category].name}</td>
                <td>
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
                <td className={action ? 'changed' : ''}>{formatEuro(value)}</td>
                <Cost plan={plan} action={action} />
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Bureaucratie</h3>
      <div style={{ display: 'flex', gap: 6 }}>
        {(['down', 'up'] as const).map((direction) => {
          const action: Action = { type: 'changeBureaucracy', countryId: country.id, direction };
          const active = findPending(pending, 'changeBureaucracy', (a) => a.direction === direction);
          return (
            <button key={direction} className={active ? 'active' : ''} onClick={() => onToggle(action)}>
              {direction === 'down' ? 'Regels schrappen' : 'Extra controles'}{' '}
              <span className="muted">{BUREAUCRACY_ACTION[direction].cost}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Kosten van een klaargezette actie in politiek vermogen; rood als het niet past. */
export function Cost({ plan, action }: { plan: Plan; action: Action | undefined }) {
  if (!action) return <td />;
  const entry = plan.byAction.get(action);
  if (!entry) return <td />;
  return (
    <td className={entry.rejected ? 'over' : 'muted'} title="Politiek vermogen">
      {entry.cost > 0 ? `−${entry.cost}` : ''}
      {entry.rejected ? ' ✕' : ''}
    </td>
  );
}
