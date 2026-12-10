// Buitenlandberichten en diplomatie voor de krant: wetten en stakingen in de
// buurlanden, sancties, toenadering en migratie.

import { LAWS } from '../../data/laws';
import { distanceKm } from '../../sim/diplomacy';
import type { DayReport } from '../../sim/report';
import type { WorldState } from '../../sim/types';
import { formatInteger } from '../format';
import type { Story } from './headlines';

/** Tot hoe ver weg (km) een buitenlands bericht de krant haalt. */
const NEWS_RANGE = 1200;

export function foreignStories(report: DayReport, world: WorldState, countryId: string): Story[] {
  const byId = new Map(world.countries.map((c) => [c.id, c]));
  const me = byId.get(countryId);
  if (!me) return [];
  const name = (id: string) => byId.get(id)?.name ?? id;
  const near = (id: string) => {
    const c = byId.get(id);
    return !!c && distanceKm(c.position, me.position) < NEWS_RANGE;
  };

  const stories: Story[] = [];
  const inflow = new Map<string, number>();
  const outflow = new Map<string, number>();

  for (const e of report.events) {
    switch (e.type) {
      case 'lawChanged': {
        if (e.countryId === countryId || !near(e.countryId)) break;
        const law = LAWS[e.law];
        stories.push({
          title: `${name(e.countryId)}: ${law.name.toLowerCase()} nu ${law.options[e.to]!.toLowerCase()}`,
          body: `Was ${law.options[e.from]!.toLowerCase()}.`,
          weight: 30,
        });
        break;
      }
      case 'relationsImproved':
        if (e.countryId === countryId) {
          stories.push({ title: `Kabinet zoekt toenadering tot ${name(e.target)}`, weight: 35 });
        } else if (e.target === countryId) {
          stories.push({ title: `${name(e.countryId)} zoekt toenadering`, weight: 40 });
        }
        break;
      case 'sanctionsChanged':
        if (e.countryId === countryId) {
          stories.push({
            title: e.active ? `Sancties tegen ${name(e.target)}` : `Sancties tegen ${name(e.target)} opgeheven`,
            weight: e.active ? 75 : 55,
          });
        } else if (e.target === countryId) {
          stories.push({
            title: e.active
              ? `${name(e.countryId)} stelt sancties tegen ons in`
              : `${name(e.countryId)} heft sancties op`,
            weight: e.active ? 85 : 60,
          });
        } else if (near(e.countryId) || near(e.target)) {
          stories.push({
            title: e.active
              ? `${name(e.countryId)} stelt sancties in tegen ${name(e.target)}`
              : `${name(e.countryId)} heft sancties tegen ${name(e.target)} op`,
            weight: 35,
          });
        }
        break;
      case 'migration':
        if (e.to === countryId) inflow.set(e.from, (inflow.get(e.from) ?? 0) + e.people);
        if (e.from === countryId) outflow.set(e.to, (outflow.get(e.to) ?? 0) + e.people);
        break;
      case 'incident':
        if (e.incident === 'strike' && e.countryId !== countryId && near(e.countryId)) {
          stories.push({ title: `Staking legt ${name(e.countryId)} plat`, weight: 30 });
        }
        break;
      default:
        break;
    }
  }

  const migration = (flows: Map<string, number>, incoming: boolean) => {
    const total = [...flows.values()].reduce((a, b) => a + b, 0);
    if (total < 1000) return;
    const top = [...flows.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => name(id));
    stories.push({
      title: incoming
        ? `${formatInteger(total)} nieuwkomers deze maand`
        : `${formatInteger(total)} inwoners vertrekken naar het buitenland`,
      body: `${incoming ? 'Vooral uit' : 'Vooral naar'} ${top.join(', ')}.`,
      weight: 30 + Math.min(40, total / 1000),
    });
  };
  migration(inflow, true);
  migration(outflow, false);
  return stories;
}
