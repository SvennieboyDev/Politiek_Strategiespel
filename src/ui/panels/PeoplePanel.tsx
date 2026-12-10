// De vijf bevolkingsgroepen: grootte, tevredenheid, richting en oorzaken.

import { Fragment } from 'react';
import { GROUP_INFO } from '../../data/groups';
import { countryGroupSatisfaction, countryGroupSize } from '../../sim/aggregate';
import type { SatisfactionReport } from '../../sim/report';
import { countrySatisfactionTarget } from '../../sim/satisfaction';
import { GROUP_IDS } from '../../sim/types';
import type { Country } from '../../sim/types';
import { satisfactionCauseLabel } from '../causes';
import { formatInteger, formatSignedPoints } from '../format';

export function PeoplePanel(props: { country: Country; preview: Country | null; report?: SatisfactionReport }) {
  const { country, preview, report } = props;
  return (
    <table className="t">
      <thead>
        <tr>
          <th />
          <th>Aantal</th>
          <th>Tevreden</th>
          <th>Δ</th>
          <th>→</th>
        </tr>
      </thead>
      <tbody>
        {GROUP_IDS.map((id) => {
          const { target, causes } = countrySatisfactionTarget(preview ?? country, id);
          const change = report ? report.groups[id].after - report.groups[id].before : undefined;
          const top = causes
            .filter((c) => Math.abs(c.value) >= 0.5)
            .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
            .slice(0, 2);
          return (
            <Fragment key={id}>
            <tr title={GROUP_INFO[id].incomeSource}>
              <td>{GROUP_INFO[id].name}</td>
              <td>{formatInteger(countryGroupSize(country, id))}</td>
              <td>{formatInteger(countryGroupSatisfaction(country, id))}</td>
              <td className={change === undefined ? '' : change > 0.05 ? 'up' : change < -0.05 ? 'down' : ''}>
                {change !== undefined && formatSignedPoints(change)}
              </td>
              <td className={preview ? 'changed' : ''}>{formatInteger(target)}</td>
            </tr>
            {top.length > 0 && (
              <tr>
                <td className="why" colSpan={5}>
                  {top.map((c) => `${satisfactionCauseLabel(c)} ${formatSignedPoints(c.value)}`).join(' · ')}
                </td>
              </tr>
            )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
