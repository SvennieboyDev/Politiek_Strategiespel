// Gegevens van één provincie, na een klik op de kaart.

import { GROUP_INFO } from '../../data/groups';
import { PROJECTS } from '../../data/projects';
import { regionPopulation, regionSatisfaction } from '../../sim/aggregate';
import { GROUP_IDS } from '../../sim/types';
import type { Country, Region } from '../../sim/types';
import { formatEuro, formatInteger, formatPercent } from '../format';

export function ProvincePanel({ country, region }: { country: Country; region: Region }) {
  const projects = PROJECTS.filter((p) => p.regionIds.includes(region.id));
  return (
    <>
      <table className="t">
        <tbody>
          <tr>
            <td>Inwoners</td>
            <td>{formatInteger(regionPopulation(region))}</td>
          </tr>
          <tr>
            <td>Bbp</td>
            <td>{formatEuro(region.economy.gdp)}</td>
          </tr>
          <tr>
            <td>Werkloosheid</td>
            <td>{formatPercent(region.economy.unemploymentRate)}</td>
          </tr>
          <tr>
            <td>Tevredenheid</td>
            <td>{formatInteger(regionSatisfaction(region))}</td>
          </tr>
        </tbody>
      </table>
      <h3>Bevolking</h3>
      <table className="t">
        <tbody>
          {GROUP_IDS.map((id) => (
            <tr key={id}>
              <td>{GROUP_INFO[id].name}</td>
              <td>{formatInteger(region.groups[id].size)}</td>
              <td>{formatInteger(region.groups[id].satisfaction)}</td>
            </tr>
          ))}
          <tr>
            <td>Kinderen</td>
            <td>{formatInteger(region.children)}</td>
            <td />
          </tr>
        </tbody>
      </table>
      {projects.length > 0 && (
        <>
          <h3>Projecten</h3>
          {projects.map((p) => {
            const state = country.projects.find((s) => s.id === p.id);
            const label =
              state?.status === 'done'
                ? 'geopend'
                : state?.status === 'building'
                  ? `${Math.floor(state.progress * 100)}%`
                  : '';
            return (
              <div key={p.id} className="project row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{p.name}</span>
                <span className="muted">{label}</span>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}
