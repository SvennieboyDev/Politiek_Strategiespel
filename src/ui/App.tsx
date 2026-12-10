// Hoofdscherm. De interface verzamelt acties; simulateDay verwerkt ze.

import { useState } from 'react';
import { createInitialWorld } from '../data/initialWorld';
import type { Action } from '../sim/actions';
import { computeBudget } from '../sim/budget';
import type { DayReport } from '../sim/report';
import { simulateDay } from '../sim/simulateDay';
import { BudgetSummary } from './BudgetSummary';
import { EconomyView } from './EconomyView';
import { GroupsView } from './GroupsView';
import { PolicyPanel } from './PolicyPanel';
import { ProvinceTable } from './ProvinceTable';
import { ReportView } from './ReportView';
import { previewCountry, upsertAction } from './pendingActions';

export function App() {
  const [world, setWorld] = useState(() => createInitialWorld(1));
  const [pending, setPending] = useState<Action[]>([]);
  const [report, setReport] = useState<DayReport | null>(null);
  const country = world.countries[0]!;
  const preview = previewCountry(country, pending);
  const currentBudget = computeBudget(country);
  const draftBudget = computeBudget(preview);

  function nextDay() {
    const result = simulateDay(world, pending);
    setWorld(result.world);
    setReport(result.report);
    setPending([]);
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>
        {country.name} — dag {world.day}
      </h1>

      <p>
        <button onClick={nextDay}>Volgende dag</button>{' '}
        {pending.length > 0 && (
          <>
            {pending.length} besluit{pending.length === 1 ? '' : 'en'} klaargezet{' '}
            <button onClick={() => setPending([])}>Wissen</button>
          </>
        )}
      </p>

      {report && <ReportView report={report} countryId={country.id} />}

      <EconomyView
        country={country}
        preview={preview}
        economy={report?.economies.find((e) => e.countryId === country.id)}
        budget={report?.budgets.find((b) => b.countryId === country.id)}
      />

      <GroupsView
        country={country}
        preview={pending.length > 0 ? preview : undefined}
        report={report?.satisfaction.find((s) => s.countryId === country.id)}
      />

      <BudgetSummary
        country={country}
        current={currentBudget}
        draft={pending.length > 0 ? draftBudget : undefined}
      />

      <PolicyPanel
        country={country}
        pending={pending}
        draftBudget={draftBudget}
        onChange={(action) => setPending((p) => upsertAction(p, action, country.policy))}
      />

      <ProvinceTable country={country} />
    </main>
  );
}
