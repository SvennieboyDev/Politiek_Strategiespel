// Voorlopig scherm: toont de startdata, zodat je kunt zien dat die klopt.

import { useState } from 'react';
import { createInitialWorld } from '../data/initialWorld';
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
import { formatEuro, formatInteger, formatPercent } from './format';

const cell = { padding: '4px 10px', textAlign: 'right' as const };
const left = { ...cell, textAlign: 'left' as const };

export function App() {
  const [world] = useState(() => createInitialWorld(1));
  const nl = world.countries[0]!;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>{nl.name} — dag {world.day}</h1>

      <h2>Economie</h2>
      <ul>
        <li>Inwoners: {formatInteger(countryPopulation(nl))}</li>
        <li>Bbp: {formatEuro(countryGdp(nl))}</li>
        <li>Werkloosheid: {formatPercent(countryUnemploymentRate(nl))}</li>
        <li>Inflatie: {formatPercent(nl.economy.inflation)}</li>
        <li>Staatsschuld: {formatEuro(nl.economy.debt)}</li>
      </ul>

      <h2>Bevolkingsgroepen</h2>
      <table style={{ borderCollapse: 'collapse' }}>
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
              <td style={cell}>{formatInteger(countryGroupSize(nl, id))}</td>
              <td style={cell}>{formatInteger(countryGroupSatisfaction(nl, id))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Provincies</h2>
      <table style={{ borderCollapse: 'collapse' }}>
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
          {nl.regions.map((r) => (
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
    </main>
  );
}
