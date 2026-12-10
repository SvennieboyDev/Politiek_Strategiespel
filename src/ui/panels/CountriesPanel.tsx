// Overzicht van alle landen. Klik op een land voor meer.

import { countryPopulation } from '../../sim/aggregate';
import type { Country } from '../../sim/types';
import { formatInteger, formatPercent } from '../format';
import { relationClass, relationOf } from './CountryPanel';

const millions = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

interface Props {
  countries: readonly Country[];
  player: Country;
  onSelect: (id: string) => void;
}

export function CountriesPanel({ countries, player, onSelect }: Props) {
  const rows = countries
    .filter((c) => c.id !== player.id)
    .map((c) => ({ c, population: countryPopulation(c), relation: relationOf(c, player) }))
    .sort((a, b) => b.relation - a.relation);
  return (
    <table className="t clickable">
      <thead>
        <tr>
          <th>Land</th>
          <th>Inwoners</th>
          <th>Groei</th>
          <th>Relatie</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ c, population, relation }) => (
          <tr key={c.id} onClick={() => onSelect(c.id)}>
            <td>
              {c.name}
              {player.sanctions.includes(c.id) && <span className="down"> ●</span>}
            </td>
            <td>{millions.format(population / 1e6)} mln</td>
            <td>{formatPercent(c.economy.growthRate)}</td>
            <td className={relationClass(relation)}>{formatInteger(relation)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
