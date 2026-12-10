// De vijf bevolkingsgroepen: grootte, tevredenheid, waar die naartoe beweegt en waarom.

import { GROUP_INFO } from '../data/groups';
import { countryGroupSatisfaction, countryGroupSize, countryPopulation } from '../sim/aggregate';
import type { SatisfactionReport } from '../sim/report';
import { countrySatisfactionTarget } from '../sim/satisfaction';
import { GROUP_IDS } from '../sim/types';
import type { Country } from '../sim/types';
import { satisfactionCauseLabel } from './causes';
import { formatInteger, formatSignedPoints } from './format';
import { cell, left, table } from './styles';

/** Zoveel oorzaken tonen we per groep (de grootste). */
const MAX_CAUSES = 3;

interface Props {
  country: Country;
  /** Het land met de klaargezette besluiten erin; alleen als er besluiten klaarstaan. */
  preview?: Country;
  report?: SatisfactionReport;
}

export function GroupsView({ country, preview, report }: Props) {
  return (
    <>
      <h2>Bevolkingsgroepen</h2>
      <p>Inwoners: {formatInteger(countryPopulation(country))}</p>
      <table style={table}>
        <thead>
          <tr>
            <th style={left}>Groep</th>
            <th style={left}>Inkomen</th>
            <th style={cell}>Aantal</th>
            <th style={cell}>Tevredenheid</th>
            <th style={cell}>Sinds gisteren</th>
            <th style={cell}>Op weg naar</th>
            {preview && <th style={cell}>Na je besluiten</th>}
            <th style={left}>Waardoor</th>
          </tr>
        </thead>
        <tbody>
          {GROUP_IDS.map((id) => {
            const { target, causes } = countrySatisfactionTarget(country, id);
            const yesterday = report?.groups[id];
            // Oorzaken die afgerond 0,0 punten zijn, laten we weg.
            const top = causes
              .filter((c) => Math.abs(c.value) >= 0.05)
              .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
              .slice(0, MAX_CAUSES);
            return (
              <tr key={id}>
                <td style={left}>{GROUP_INFO[id].name}</td>
                <td style={left}>{GROUP_INFO[id].incomeSource}</td>
                <td style={cell}>{formatInteger(countryGroupSize(country, id))}</td>
                <td style={cell}>{formatInteger(countryGroupSatisfaction(country, id))}</td>
                <td style={cell}>
                  {yesterday && formatSignedPoints(yesterday.after - yesterday.before)}
                </td>
                <td style={cell}>{formatInteger(target)}</td>
                {preview && (
                  <td style={cell}>
                    <strong>{formatInteger(countrySatisfactionTarget(preview, id).target)}</strong>
                  </td>
                )}
                <td style={left}>
                  {top.length === 0
                    ? 'Alles normaal'
                    : top
                        .map((c) => `${satisfactionCauseLabel(c)} ${formatSignedPoints(c.value)}`)
                        .join(' · ')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p style={{ color: '#666' }}>
        Tevredenheid loopt van 0 tot 100 en beweegt elke speldag een stukje richting "op weg
        naar". Bij "waardoor" staan de grootste oorzaken in punten.
      </p>
    </>
  );
}
