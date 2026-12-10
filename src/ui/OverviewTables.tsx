// Overzicht van een land: economie, bevolkingsgroepen en provincies.

import { GROUP_INFO } from '../data/groups';
import {
  countryGdp,
  countryGroupSatisfaction,
  countryGroupSize,
  countryPopulation,
  countryUnemploymentRate,
  regionPopulation,
} from '../sim/aggregate';
import { GROUP_IDS } from '../sim/types';
import type { Country } from '../sim/types';
import { formatEuro, formatInteger, formatPercent } from './format';
import { cell, left, table } from './styles';

export function OverviewTables({ country }: { country: Country }) {
  return (
    <>
      <h2>Economie</h2>
      <ul>
        <li>Inwoners: {formatInteger(countryPopulation(country))}</li>
        <li>Bbp: {formatEuro(countryGdp(country))}</li>
        <li>Werkloosheid: {formatPercent(countryUnemploymentRate(country))}</li>
        <li>Inflatie: {formatPercent(country.economy.inflation)}</li>
        <li>Staatsschuld: {formatEuro(country.economy.debt)}</li>
      </ul>

      <h2>Bevolkingsgroepen</h2>
      <table style={table}>
        <thead>
          <tr>
            <th style={left}>Groep</th>
            <th style={left}>Inkomen</th>
            <th style={cell}>Aantal</th>
            <th style={cell}>Tevredenheid</th>
          </tr>
        </thead>
        <tbody>
          {GROUP_IDS.map((id) => (
            <tr key={id}>
              <td style={left}>{GROUP_INFO[id].name}</td>
              <td style={left}>{GROUP_INFO[id].incomeSource}</td>
              <td style={cell}>{formatInteger(countryGroupSize(country, id))}</td>
              <td style={cell}>{formatInteger(countryGroupSatisfaction(country, id))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Provincies</h2>
      <table style={table}>
        <thead>
          <tr>
            <th style={left}>Provincie</th>
            <th style={cell}>Inwoners</th>
            <th style={cell}>Kinderen</th>
            {GROUP_IDS.map((id) => (
              <th key={id} style={cell}>
                {GROUP_INFO[id].name}
              </th>
            ))}
            <th style={cell}>Bbp</th>
            <th style={cell}>Werkloosheid</th>
          </tr>
        </thead>
        <tbody>
          {country.regions.map((r) => (
            <tr key={r.id}>
              <td style={left}>{r.name}</td>
              <td style={cell}>{formatInteger(regionPopulation(r))}</td>
              <td style={cell}>{formatInteger(r.children)}</td>
              {GROUP_IDS.map((id) => (
                <td key={id} style={cell}>
                  {formatInteger(r.groups[id].size)}
                </td>
              ))}
              <td style={cell}>{formatEuro(r.economy.gdp)}</td>
              <td style={cell}>{formatPercent(r.economy.unemploymentRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
