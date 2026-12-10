// Toont het rapport van de laatst doorgerekende dag (voorloper van de dagkrant).

import { SPENDING_INFO, TAX_INFO } from '../data/policyLabels';
import type { BudgetReport, DayReport, RejectionReason, ReportEvent } from '../sim/report';
import { formatEuro, formatEuroChange, formatPercent } from './format';

const REJECTION_TEXT: Record<RejectionReason, string> = {
  unknownCountry: 'onbekend land',
  outOfRange: 'waarde buiten het toegestane bereik',
};

function describe(event: ReportEvent): string {
  switch (event.type) {
    case 'taxChanged':
      return `${TAX_INFO[event.tax].name}: ${formatPercent(event.from)} → ${formatPercent(event.to)}`;
    case 'spendingChanged':
      return `${SPENDING_INFO[event.category].name}: ${formatEuro(event.from)} → ${formatEuro(event.to)}`;
    case 'actionRejected':
      return `Besluit geweigerd: ${REJECTION_TEXT[event.reason]}`;
  }
}

function describeBudget(b: BudgetReport): string {
  const result =
    b.balanceToday < 0
      ? `een tekort van ${formatEuro(-b.balanceToday)}`
      : `een overschot van ${formatEuro(b.balanceToday)}`;
  return (
    `Begroting: ${result}. Staatsschuld: ${formatEuro(b.debtBefore)} → ` +
    `${formatEuro(b.debtAfter)} (${formatEuroChange(b.debtAfter - b.debtBefore)}).`
  );
}

export function ReportView({ report, countryId }: { report: DayReport; countryId: string }) {
  const budget = report.budgets.find((b) => b.countryId === countryId);
  return (
    <section>
      <h2>Wat er op dag {report.day} gebeurde</h2>
      {report.events.length === 0 ? (
        <p>Geen besluiten genomen.</p>
      ) : (
        <ul>
          {report.events.map((event, i) => (
            <li key={i}>{describe(event)}</li>
          ))}
        </ul>
      )}
      {budget && <p>{describeBudget(budget)}</p>}
    </section>
  );
}
