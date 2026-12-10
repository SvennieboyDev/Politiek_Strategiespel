// Economie in één tabel: waarde, verandering sinds gisteren en de oorzaken.

import type { ReactNode } from 'react';
import { countryGdp, countryUnemploymentRate } from '../sim/aggregate';
import { growthCauses } from '../sim/economy';
import type { BudgetReport, Cause, EconomyReport } from '../sim/report';
import type { Country } from '../sim/types';
import { causeLabel } from './causes';
import type { CauseContext } from './causes';
import { formatEuro, formatEuroChange, formatPercent, formatSignedPercent } from './format';
import { cell, left, table } from './styles';

interface Props {
  country: Country;
  /** Het land met de klaargezette besluiten erin, voor de verwachte groei. */
  preview: Country;
  economy?: EconomyReport;
  budget?: BudgetReport;
}

const totalGrowth = (c: Country) => growthCauses(c).reduce((s, x) => s + x.value, 0);

export function EconomyView({ country, preview, economy, budget }: Props) {
  const expected = totalGrowth(country);
  const expectedAfter = totalGrowth(preview);

  return (
    <>
      <h2>Economie</h2>
      <table style={table}>
        <thead>
          <tr>
            <th style={left}></th>
            <th style={cell}>Nu</th>
            <th style={cell}>Sinds gisteren</th>
            <th style={left}>Waardoor</th>
          </tr>
        </thead>
        <tbody>
          <Row
            label="Bbp"
            value={formatEuro(countryGdp(country))}
            change={economy && formatEuroChange(economy.gdpAfter - economy.gdpBefore)}
            causes={economy && <Causes causes={economy.growthCauses} context="growth" />}
          />
          <Row
            label="Groei (per jaar)"
            value={formatPercent(country.economy.growthRate)}
          />
          <Row
            label="Werkloosheid"
            value={formatPercent(countryUnemploymentRate(country))}
            change={
              economy &&
              formatSignedPercent(economy.unemploymentAfter - economy.unemploymentBefore, 3)
            }
            causes={
              economy && (
                <Causes causes={economy.unemploymentCauses} context="unemployment" decimals={3} />
              )
            }
          />
          <Row
            label="Inflatie"
            value={formatPercent(country.economy.inflation)}
            change={economy && formatSignedPercent(economy.inflationAfter - economy.inflationBefore)}
            causes={economy && <Causes causes={economy.inflationCauses} context="inflation" />}
          />
          <Row
            label="Staatsschuld"
            value={formatEuro(country.economy.debt)}
            change={budget && formatEuroChange(budget.debtAfter - budget.debtBefore)}
            causes={
              budget &&
              (budget.balanceToday < 0 ? 'Begrotingstekort' : 'Begrotingsoverschot')
            }
          />
          <Row
            label="Rente op de staatsschuld"
            value={formatPercent(country.economy.interestRate)}
            change={
              economy &&
              formatSignedPercent(economy.interestRateAfter - economy.interestRateBefore, 3)
            }
          />
        </tbody>
      </table>
      <p>
        Verwachte groei bij het huidige beleid: {formatPercent(expected)} per jaar
        {expectedAfter !== expected && (
          <>
            ; <strong>na je besluiten: {formatPercent(expectedAfter)}</strong>
          </>
        )}
        .
      </p>
    </>
  );
}

function Row(props: {
  label: string;
  value: string;
  change?: string | undefined;
  causes?: ReactNode;
}) {
  return (
    <tr>
      <td style={left}>{props.label}</td>
      <td style={cell}>{props.value}</td>
      <td style={cell}>{props.change ?? ''}</td>
      <td style={left}>{props.causes}</td>
    </tr>
  );
}

function Causes(props: { causes: Cause[]; context: CauseContext; decimals?: number }) {
  const { causes, context, decimals = 2 } = props;
  return (
    <>
      {causes.map((c, i) => (
        <span key={i}>
          {i > 0 && ' · '}
          {causeLabel(c, context)} {formatSignedPercent(c.value, decimals)}
        </span>
      ))}
    </>
  );
}
