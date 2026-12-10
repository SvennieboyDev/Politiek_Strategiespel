// Maakt krantenkoppen uit het dagrapport. Hoe hoger het gewicht, hoe groter
// en hoger het bericht in de krant staat.

import { GROUP_INFO } from '../../data/groups';
import { SPENDING_INFO, TAX_INFO } from '../../data/policyLabels';
import { LAWS } from '../../data/laws';
import { findProject } from '../../data/projects';
import { TREND_GROWTH } from '../../sim/balance';
import type { DayReport, ReportEvent } from '../../sim/report';
import { GROUP_IDS } from '../../sim/types';
import type { WorldState } from '../../sim/types';
import { satisfactionCauseLabel } from '../causes';
import { formatEuro, formatInteger, formatPercent } from '../format';
import { foreignStories } from './foreignNews';

export interface Story {
  title: string;
  body?: string;
  weight: number;
}

const projectName = (id: string | undefined) => (id && findProject(id)?.name) || 'project';

function fromEvent(e: ReportEvent): Story | null {
  switch (e.type) {
    case 'taxChanged': {
      const up = e.to > e.from;
      return {
        title: `${TAX_INFO[e.tax].name} ${up ? 'omhoog' : 'omlaag'} naar ${formatPercent(e.to)}`,
        body: `Was ${formatPercent(e.from)}.`,
        weight: 50 + Math.abs(e.to - e.from) * 1000,
      };
    }
    case 'spendingChanged': {
      const up = e.to > e.from;
      const name = SPENDING_INFO[e.category].name.toLowerCase();
      return {
        title: up ? `Meer geld voor ${name}` : `Kabinet bezuinigt op ${name}`,
        body: `${formatEuro(e.from)} → ${formatEuro(e.to)} per jaar.`,
        weight: 40 + Math.abs(e.to / e.from - 1) * 100,
      };
    }
    case 'bureaucracyAction':
      return e.direction === 'down'
        ? { title: 'Kabinet schrapt regels', weight: 35 }
        : { title: 'Strengere controles bij de overheid', weight: 30 };
    case 'projectStarted':
      return { title: `Bouw ${projectName(e.projectId)} begonnen`, weight: 65 };
    case 'projectCompleted':
      return { title: `${projectName(e.projectId)} geopend`, weight: 95 };
    case 'incident':
      switch (e.incident) {
        case 'taxError':
          return {
            title: 'Fout bij Belastingdienst',
            body: `Er is ${formatEuro(e.amount ?? 0)} te weinig geïnd.`,
            weight: 70,
          };
        case 'scandal':
          return { title: 'Schandaal op ministerie', weight: 75 };
        case 'projectDelay':
          return { title: `Vertraging bij ${projectName(e.projectId)}`, weight: 55 };
        case 'cracks':
          return { title: 'Burgers vallen tussen wal en schip', weight: 60 };
        case 'strike':
          return { title: 'Landelijke staking legt land plat', weight: 85 };
      }
      return null;
    case 'lawChanged': {
      const law = LAWS[e.law];
      return {
        title: `${law.name}: ${law.options[e.to]!.toLowerCase()}`,
        body: `Was ${law.options[e.from]!.toLowerCase()}.`,
        weight: 60 + law.salience * 5,
      };
    }
    case 'brainDrain':
      return {
        title: 'Ondernemers en studenten vertrekken',
        body: `${formatInteger(e.people)} mensen verlieten het land.`,
        weight: 80,
      };
    default:
      return null;
  }
}

export function headlines(report: DayReport, countryId: string, world?: WorldState): Story[] {
  const stories: Story[] = world ? foreignStories(report, world, countryId) : [];
  for (const e of report.events) {
    if ('countryId' in e && e.countryId !== countryId) continue;
    const story = fromEvent(e);
    if (story) stories.push(story);
  }

  const eco = report.economies.find((x) => x.countryId === countryId);
  if (eco) {
    if (eco.growthRate < 0) {
      stories.push({ title: 'Economie krimpt', body: `${formatPercent(eco.growthRate)} op jaarbasis.`, weight: 70 });
    } else if (Math.abs(eco.growthRate - TREND_GROWTH) > 0.002) {
      const up = eco.growthRate > TREND_GROWTH;
      stories.push({
        title: up ? `Economie groeit ${formatPercent(eco.growthRate)}` : `Groei zakt naar ${formatPercent(eco.growthRate)}`,
        weight: 35,
      });
    }
    const du = eco.unemploymentAfter - eco.unemploymentBefore;
    if (Math.abs(du) >= 0.0005) {
      stories.push({
        title: `Werkloosheid ${du > 0 ? 'stijgt' : 'daalt'} naar ${formatPercent(eco.unemploymentAfter)}`,
        weight: 45 + Math.abs(du) * 10000,
      });
    }
    const di = eco.inflationAfter - eco.inflationBefore;
    if (Math.abs(di) >= 0.003) {
      stories.push({
        title: `Inflatie ${di > 0 ? 'loopt op' : 'daalt'} naar ${formatPercent(eco.inflationAfter)}`,
        weight: 40 + Math.abs(di) * 2000,
      });
    }
  }

  const budget = report.budgets.find((x) => x.countryId === countryId);
  if (eco && budget) {
    const before = budget.debtBefore / eco.gdpBefore;
    const after = budget.debtAfter / eco.gdpAfter;
    for (const line of [0.6, 0.9, 1.2]) {
      if ((before < line) !== (after < line)) {
        stories.push({
          title: `Staatsschuld ${after > before ? 'boven' : 'onder'} ${formatPercent(line)} van bbp`,
          weight: 65,
        });
      }
    }
  }

  const pol = report.politics.find((x) => x.countryId === countryId);
  if (pol) {
    const d = pol.popularityAfter - pol.popularityBefore;
    if (Math.abs(d) >= 1) {
      stories.push({
        title: d > 0 ? 'Kabinet wint aan populariteit' : 'Populariteit kabinet daalt',
        body: `${formatInteger(pol.popularityBefore)} → ${formatInteger(pol.popularityAfter)}.`,
        weight: 45 + Math.abs(d) * 3,
      });
    }
  }

  const sat = report.satisfaction.find((x) => x.countryId === countryId);
  if (sat) {
    const [id, change] = GROUP_IDS.map((g) => [g, sat.groups[g].after - sat.groups[g].before] as const).sort(
      (a, b) => Math.abs(b[1]) - Math.abs(a[1]),
    )[0]!;
    if (Math.abs(change) >= 1) {
      const name = GROUP_INFO[id].name;
      const cause = [...sat.groups[id].causes].sort((a, b) =>
        change < 0 ? a.value - b.value : b.value - a.value,
      )[0];
      stories.push({
        title: change < 0 ? `Onvrede onder ${name.toLowerCase()}` : `${name} tevredener`,
        body: cause ? `${satisfactionCauseLabel(cause)}.` : undefined,
        weight: 50 + Math.abs(change) * 4,
      });
    }
  }

  if (stories.length === 0) stories.push({ title: 'Rustige maand in Den Haag', weight: 1 });
  return stories.sort((a, b) => b.weight - a.weight);
}
