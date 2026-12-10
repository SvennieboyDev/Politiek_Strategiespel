// Grote projecten op de kaart. In de spaarfase gestippeld en licht, tijdens de
// bouw gestippeld in de kleur van het spel, en na oplevering als echte weg,
// spoorlijn of dijk.

import { useMemo } from 'react';
import { PROJECTS } from '../../data/projects';
import type { Country } from '../../sim/types';
import { geoToPath, project } from './projection';

interface Props {
  country: Country;
  upp: number;
  /** Ook projecten tonen waar nog niet voor gespaard is (als het projectenpaneel open is). */
  showPlanned: boolean;
}

export function ProjectLayer({ country, upp, showPlanned }: Props) {
  const paths = useMemo(
    () =>
      new Map(
        PROJECTS.filter((p) => p.countryId === country.id).map((p) => [
          p.id,
          geoToPath({ type: 'MultiLineString', coordinates: p.route }) ?? '',
        ]),
      ),
    [country.id],
  );

  return (
    <g className="projects">
      {PROJECTS.filter((p) => p.countryId === country.id).map((info) => {
        const state = country.projects.find((s) => s.id === info.id);
        const status = !state || (state.status === 'saving' && state.saved === 0) ? 'planned' : state.status;
        if (status === 'planned' && !showPlanned) return null;
        const cls = `project-shape ${info.kind} ${status}`;
        if (info.kind === 'site') {
          const [x, y] = project(info.route[0]![0]![0], info.route[0]![0]![1]);
          const s = 9 * upp;
          return (
            <rect key={info.id} className={cls} x={x - s / 2} y={y - s / 2} width={s} height={s}>
              <title>{info.name}</title>
            </rect>
          );
        }
        return (
          <path key={info.id} className={cls} d={paths.get(info.id)}>
            <title>{info.name}</title>
          </path>
        );
      })}
    </g>
  );
}
