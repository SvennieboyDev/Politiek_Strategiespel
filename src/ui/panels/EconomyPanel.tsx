// Economie en begroting: waarde, verandering sinds gisteren en oorzaken.

import type { ReactNode } from 'react';
import { countryGdp, countryUnemploymentRate } from '../../sim/aggregate';
import { YEARS_PER_GAME_DAY } from '../../sim/balance';
import type { Budget } from '../../sim/budget';
import { growthCauses } from '../../sim/economy';
import type { BudgetReport, Cause, EconomyReport } from '../../sim/report';
import type { Country } from '../../sim/types';
import { causeLabel } from '../causes';
import type { CauseContext } from '../causes';
import { formatEuro, formatEuroChange, formatPercent, formatSignedPercent } from '../format';

interface Props {
  country: Country;
  preview: Country | null;
  economy?: EconomyReport;
  budget?: BudgetReport;
  current: Budget;
  draft: Budget | null;
}

const totalGrowth = (c: Country) => growthCauses(c).reduce((s, x) => s + x.value, 0);

export function EconomyPanel({ country, preview, economy: e, budget: b, current, draft }: Props) {
  const gdp = countryGdp(country);
  const budgets = draft ? [current, draft] : [current];
  return (
    <>
      <table className="t">
        <thead>
          <tr>
            <th />
            <th>Nu</th>
            <th>Δ</th>
          </tr>
        </thead>
        <tbody>
          <Row label="Bbp" value={formatEuro(gdp)} change={e && formatEuroChange(e.gdpAfter - e.gdpBefore)} sign={e && e.gdpAfter - e.gdpBefore} why={e && causesText(e.growthCauses, 'growth')} />
          <Row
            label="Groei"
            value={formatPercent(country.economy.growthRate)}
            why={preview && <strong>→ {formatPercent(totalGrowth(preview))}</strong>}
          />
          <Row label="Werkloosheid" value={formatPercent(countryUnemploymentRate(country))} change={e && formatSignedPercent(e.unemploymentAfter - e.unemploymentBefore)} sign={e && e.unemploymentBefore - e.unemploymentAfter} why={e && causesText(e.unemploymentCauses, 'unemployment', 3)} />
          <Row label="Inflatie" value={formatPercent(country.economy.inflation)} change={e && formatSignedPercent(e.inflationAfter - e.inflationBefore)} sign={e && e.inflationBefore - e.inflationAfter} why={e && causesText(e.inflationCauses, 'inflation')} />
          <Row label="Staatsschuld" value={formatEuro(country.economy.debt)} change={b && formatEuroChange(b.debtAfter - b.debtBefore)} sign={b && b.debtBefore - b.debtAfter} why={b && b.oneOffCosts > 0 ? `Waarvan eenmalig ${formatEuro(b.oneOffCosts)}` : undefined} />
          <Row label="Schuld / bbp" value={formatPercent(country.economy.debt / gdp)} />
          <Row label="Rente" value={formatPercent(country.economy.interestRate)} />
        </tbody>
      </table>

      <h3>Begroting per jaar</h3>
      <table className="t">
        <thead>
          <tr>
            <th />
            <th>Nu</th>
            {draft && <th>Na besluiten</th>}
          </tr>
        </thead>
        <tbody>
          {(
            [
              ['Inkomsten', (x: Budget) => formatEuro(x.totalRevenue)],
              ['Uitgaven', (x: Budget) => formatEuro(x.totalSpending - x.interest - x.projects)],
              ['Projecten', (x: Budget) => formatEuro(x.projects)],
              ['Rente', (x: Budget) => formatEuro(x.interest)],
              ['Saldo', (x: Budget) => formatEuroChange(x.balance)],
              ['Saldo / bbp', (x: Budget) => formatPercent(x.balance / gdp)],
              ['Per maand', (x: Budget) => formatEuroChange(x.balance * YEARS_PER_GAME_DAY)],
            ] as const
          ).map(([label, show]) => (
            <tr key={label}>
              <td>{label}</td>
              {budgets.map((x, i) => (
                <td key={i} className={i === 1 ? 'changed' : ''}>
                  {show(x)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Row(props: { label: string; value: string; change?: string | undefined; sign?: number | undefined; why?: ReactNode }) {
  // Een verandering die afgerond nul is, tonen we niet.
  const change = props.change && /[1-9]/.test(props.change) ? props.change : '';
  const cls = !change || props.sign === undefined ? '' : props.sign > 0 ? 'up' : 'down';
  const why = props.why;
  return (
    <>
      <tr>
        <td>{props.label}</td>
        <td>{props.value}</td>
        <td className={cls}>{change}</td>
      </tr>
      {why ? (
        <tr>
          <td className="why" colSpan={3}>
            {why}
          </td>
        </tr>
      ) : null}
    </>
  );
}

function causesText(causes: Cause[], context: CauseContext, decimals = 2): string {
  const shown = causes.filter((c) => c.kind !== 'trend' && Math.abs(c.value) >= 0.00005);
  return shown.map((c) => `${causeLabel(c, context)} ${formatSignedPercent(c.value, decimals)}`).join(' · ');
}
