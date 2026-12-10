// Grote projecten: sparen in een pot, bouwen, opleveren.

import { PROJECTS } from '../../data/projects';
import type { Action } from '../../sim/actions';
import type { Country } from '../../sim/types';
import { formatEuro, formatInteger } from '../format';
import { findPending } from '../pendingActions';
import type { Plan } from '../plan';

interface Props {
  country: Country;
  pending: readonly Action[];
  plan: Plan;
  onChange: (action: Action) => void;
}

export function ProjectsPanel({ country, pending, plan, onChange }: Props) {
  const regionName = (id: string) => country.regions.find((r) => r.id === id)?.name ?? id;
  return (
    <>
      {PROJECTS.filter((p) => p.countryId === country.id).map((info) => {
        const state = country.projects.find((p) => p.id === info.id);
        const status = state?.status ?? 'saving';
        const saved = state?.saved ?? 0;
        const action = findPending(pending, 'fundProject', (a) => a.projectId === info.id);
        const amount = action?.amount ?? 0;
        const needed = info.capitalCost - saved;
        const max = Math.min(needed, amount + Math.max(0, plan.capitalLeft));
        const rejected = action ? plan.byAction.get(action)?.rejected : false;
        return (
          <div className="project" key={info.id}>
            <div className="row">
              <strong>{info.name}</strong>
              <span className="muted">
                {formatEuro(info.moneyCost)} · {info.months} mnd
              </span>
            </div>
            <div className="muted">{info.regionIds.map(regionName).join(', ')}</div>
            {status === 'saving' && (
              <>
                <div className="row">
                  <span>
                    {formatInteger(saved + amount)} / {formatInteger(info.capitalCost)}
                  </span>
                  <input
                    type="range"
                    aria-label={`Sparen voor ${info.name}`}
                    min={0}
                    max={Math.max(max, 0)}
                    step={1}
                    value={Math.min(amount, Math.max(max, 0))}
                    onChange={(e) =>
                      onChange({
                        type: 'fundProject',
                        countryId: country.id,
                        projectId: info.id,
                        amount: Number(e.target.value),
                      })
                    }
                  />
                  <span className={rejected ? 'over' : 'muted'}>{amount > 0 ? `−${amount}` : ''}</span>
                </div>
                <div className="bar">
                  <div style={{ width: `${((saved + amount) / info.capitalCost) * 100}%` }} />
                </div>
              </>
            )}
            {status === 'building' && (
              <>
                <div className="row">
                  <span>In aanbouw</span>
                  <span>{Math.floor((state?.progress ?? 0) * 100)}%</span>
                </div>
                <div className="bar">
                  <div style={{ width: `${(state?.progress ?? 0) * 100}%` }} />
                </div>
              </>
            )}
            {status === 'done' && <div className="up">Geopend</div>}
          </div>
        );
      })}
    </>
  );
}
