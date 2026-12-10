// Wetten: per wet een rij opties. De stip eronder is de publieke opinie.

import { LAWS } from '../../data/laws';
import type { Action } from '../../sim/actions';
import { actionCost } from '../../sim/capital';
import { LAW_IDS } from '../../sim/types';
import type { Country, LawId } from '../../sim/types';
import { formatInteger } from '../format';
import { findPending } from '../pendingActions';
import type { Plan } from '../plan';

interface Props {
  country: Country;
  pending: readonly Action[];
  plan: Plan;
  onChange: (action: Action) => void;
}

export function LawsPanel({ country, pending, plan, onChange }: Props) {
  return (
    <div className="laws">
      {LAW_IDS.map((id) => {
        const info = LAWS[id];
        const current = country.laws[id];
        const action = findPending(pending, 'setLaw', (a) => a.law === id);
        const chosen = action?.value ?? current;
        const result = action ? plan.byAction.get(action) : undefined;
        const last = info.options.length - 1;
        return (
          <div className="law" key={id}>
            <div className="row">
              <span>{info.name}</span>
              {result && (
                <span className={result.rejected ? 'over' : 'muted'}>−{formatInteger(result.cost)}</span>
              )}
            </div>
            <div className="options">
              {info.options.map((label, i) => {
                const cost = i === current ? 0 : actionCost(country, setLaw(country.id, id, i));
                let cls = '';
                if (i === current) cls = 'current';
                if (i === chosen && i !== current) cls = 'chosen';
                return (
                  <button
                    key={label}
                    className={cls}
                    title={cost > 0 ? `${formatInteger(cost)} vermogen` : undefined}
                    onClick={() => onChange(setLaw(country.id, id, i))}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="opinion" title="Publieke opinie" style={{ margin: `2px ${50 / info.options.length}%` }}>
              <div style={{ left: `${(country.opinion[id] / last) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function setLaw(countryId: string, law: LawId, value: number): Action {
  return { type: 'setLaw', countryId, law, value };
}
