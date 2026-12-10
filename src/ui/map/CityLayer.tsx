// Steden op de kaart: een stip die meegroeit met het aantal inwoners, en een naam
// zodra je ver genoeg bent ingezoomd. Klik op een stad voor de gegevens.

import type { City, WorldState } from '../../sim/types';
import { project } from './projection';

/** Kleinste stad die nog getoond wordt bij deze zoomstand (eigen land: kleiner). */
function minimumPopulation(upp: number): number {
  if (upp > 1.2) return 4_000_000;
  if (upp > 0.6) return 1_500_000;
  if (upp > 0.3) return 600_000;
  if (upp > 0.15) return 250_000;
  if (upp > 0.07) return 100_000;
  return 0;
}

/** Straal in schermpixels. */
export function cityRadius(population: number): number {
  return Math.min(7, Math.max(1.8, 1.2 + 1.5 * Math.log10(population / 30_000)));
}

interface Props {
  world: WorldState;
  upp: number;
  selected: string | null;
}

export function CityLayer({ world, upp, selected }: Props) {
  const shown: Array<{ city: City; own: boolean; x: number; y: number }> = [];
  const min = minimumPopulation(upp);
  for (const country of world.countries) {
    const own = country.id === world.playerCountryId;
    for (const region of country.regions) {
      for (const city of region.cities) {
        if (city.population < (own ? min * 0.4 : min) && !city.capital) continue;
        if (city.capital && !own && upp > 1.2) continue;
        const [x, y] = project(city.lon, city.lat);
        shown.push({ city, own, x, y });
      }
    }
  }
  // Grote steden eerst: die krijgen voorrang bij het plaatsen van namen.
  shown.sort((a, b) => b.city.population - a.city.population);
  const font = 11 * upp;
  const placed: Box[] = [];
  const labels = shown.filter(({ city, x, y }) => {
    const r = cityRadius(city.population) * upp;
    const box: Box = [x + r, y - font * 0.6, x + r + 2 * upp + city.name.length * font * 0.56, y + font * 0.6];
    if (placed.some((b) => overlaps(b, box))) return false;
    placed.push(box);
    return true;
  });
  return (
    <g className="cities">
      {[...shown].reverse().map(({ city, own, x, y }) => (
        <circle
          key={city.id}
          className={cityClass(city, own, selected)}
          cx={x}
          cy={y}
          r={cityRadius(city.population) * upp}
          data-city={city.id}
        />
      ))}
      {labels.map(({ city, own, x, y }) => (
        <text
          key={city.id}
          className={cityClass(city, own, selected)}
          x={x + (cityRadius(city.population) + 2) * upp}
          y={y + font * 0.35}
          style={{ fontSize: font, strokeWidth: 3 * upp }}
          data-city={city.id}
        >
          {city.name}
        </text>
      ))}
    </g>
  );
}

type Box = [number, number, number, number];

function overlaps(a: Box, b: Box): boolean {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
}

function cityClass(city: City, own: boolean, selected: string | null): string {
  return `city${own ? ' own' : ''}${city.capital ? ' capital' : ''}${city.id === selected ? ' selected' : ''}`;
}
