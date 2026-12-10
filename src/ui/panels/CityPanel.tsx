// Een stad, na een klik op de kaart.

import type { City, Country, Region } from '../../sim/types';
import { formatInteger } from '../format';

interface Props {
  city: City;
  region: Region;
  country: Country;
}

export function CityPanel({ city, region, country }: Props) {
  return (
    <table className="t">
      <tbody>
        <tr>
          <td>Inwoners</td>
          <td>{formatInteger(city.population)}</td>
        </tr>
        <tr>
          <td>Regio</td>
          <td>{region.name}</td>
        </tr>
        <tr>
          <td>Land</td>
          <td>{country.name}</td>
        </tr>
        {city.capital && (
          <tr>
            <td colSpan={2}>Hoofdstad</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
