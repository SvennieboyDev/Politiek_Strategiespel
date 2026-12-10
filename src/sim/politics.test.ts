import { describe, expect, it } from 'vitest';
import { createInitialWorld, createNetherlands } from '../data/initialWorld';
import { findProject } from '../data/projects';
import type { Action } from './actions';
import { countryGroupSize } from './aggregate';
import { CAPITAL_MAX, CAPITAL_MIN } from './balance';
import { computeBudget } from './budget';
import { actionCost, capitalBudget } from './capital';
import { growthCauses } from './economy';
import { incidentChance, strikeChance } from './incidents';
import { popularity } from './politics';
import { simulateDay } from './simulateDay';
import { GROUP_IDS } from './types';
import type { WorldState } from './types';

const nl = (w: WorldState) => w.countries[0]!;
const tax = (value: number): Action => ({ type: 'setTaxRate', countryId: 'NLD', tax: 'income', value });
const fund = (amount: number, projectId = 'drielandentrein'): Action => ({
  type: 'fundProject',
  countryId: 'NLD',
  projectId,
  amount,
});

describe('populariteit en dagbudget', () => {
  it('start rond de gemiddelde tevredenheid, met een passend dagbudget', () => {
    const country = createNetherlands();
    expect(country.politics.popularity).toBeGreaterThan(45);
    expect(country.politics.popularity).toBeLessThan(60);
    expect(country.politics.capital).toBe(capitalBudget(country.politics.popularity));
  });

  it('geeft ook bij 0% populariteit een klein budget', () => {
    expect(capitalBudget(0)).toBe(CAPITAL_MIN);
    expect(capitalBudget(100)).toBe(CAPITAL_MAX);
  });

  it('volgt na een dag de tevredenheid van de groepen', () => {
    const { world } = simulateDay(createInitialWorld(1, ['NLD']), []);
    expect(nl(world).politics.popularity).toBeCloseTo(popularity(nl(world)), 10);
  });
});

describe('kosten van besluiten', () => {
  const country = createNetherlands();

  it('zijn hoger voor grotere veranderingen', () => {
    expect(actionCost(country, tax(0.3893))).toBeGreaterThan(actionCost(country, tax(0.3793)));
  });

  it('zijn hoger als het besluit tegen de publieke opinie ingaat', () => {
    expect(actionCost(country, tax(0.3893))).toBeGreaterThan(actionCost(country, tax(0.3493)));
  });

  it('zijn hoger bij meer bureaucratie', () => {
    const rigid = structuredClone(country);
    rigid.politics.bureaucracy = 90;
    expect(actionCost(rigid, tax(0.3893))).toBeGreaterThan(actionCost(country, tax(0.3893)));
  });

  it('weigert besluiten waarvoor het vermogen niet toereikend is', () => {
    const { world, report } = simulateDay(createInitialWorld(1, ['NLD']), [tax(0.6)]);
    expect(report.events[0]).toMatchObject({ type: 'actionRejected', reason: 'notEnoughCapital' });
    expect(nl(world).policy.taxes.income).toBeCloseTo(0.3693, 10);
  });

  it('laat niet-besteed vermogen vervallen', () => {
    const { world, report } = simulateDay(createInitialWorld(1, ['NLD']), []);
    expect(nl(world).politics.capital).toBe(report.politics[0]!.capitalNext);
    expect(nl(world).politics.capital).toBe(capitalBudget(nl(world).politics.popularity));
  });
});

describe('projecten', () => {
  const info = findProject('drielandentrein')!;

  it('sparen over meerdere dagen in een pot en starten als de pot vol is', () => {
    let w = createInitialWorld(1, ['NLD']);
    let days = 0;
    while (nl(w).projects[0]?.status !== 'building' && days < 20) {
      w = simulateDay(w, [fund(nl(w).politics.capital)]).world;
      days++;
    }
    expect(days).toBeGreaterThan(1);
    expect(nl(w).projects[0]!.saved).toBe(info.capitalCost);
    expect(computeBudget(nl(w)).projects).toBeCloseTo((info.moneyCost / info.months) * 12, 0);
  });

  it('worden opgeleverd en laten de provincie harder groeien', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    let w = simulateDay(w0, [fund(info.capitalCost)]).world;
    for (let i = 0; i < info.months + 10; i++) w = simulateDay(w, []).world;
    expect(nl(w).projects[0]!.status).toBe('done');
    const limburg = nl(w).regions.find((r) => r.id === 'limburg')!;
    expect(limburg.economy.growthBonus).toBeCloseTo(info.growthBonus, 10);
  });

  it('weigert onbekende of al gestarte projecten', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    const r1 = simulateDay(w0, [fund(10, 'bestaat-niet')]).report;
    expect(r1.events[0]).toMatchObject({ reason: 'unknownProject' });
    const r2 = simulateDay(w0, [fund(info.capitalCost), fund(10)]).report;
    expect(r2.events[1]).toMatchObject({ reason: 'projectNotOpen' });
  });

  it('rekent nooit meer vermogen dan nog nodig is', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    const r = simulateDay(w0, [fund(10_000)]).report;
    expect(r.events[0]).toMatchObject({ type: 'projectFunded', amount: info.capitalCost });
    expect(r.politics[0]!.capitalSpent).toBe(info.capitalCost);
  });
});

describe('bureaucratie', () => {
  it('groeit vanzelf en door besluiten', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    const quiet = nl(simulateDay(w0, []).world).politics.bureaucracy;
    const busy = nl(simulateDay(w0, [tax(0.37)]).world).politics.bureaucracy;
    expect(quiet).toBeGreaterThan(nl(w0).politics.bureaucracy);
    expect(busy).toBeGreaterThan(quiet);
  });

  it('stijgt harder als ambtenarensalarissen omlaag gaan', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    const cut: Action = {
      type: 'setSpending',
      countryId: 'NLD',
      category: 'civilServiceWages',
      value: nl(w0).policy.spending.civilServiceWages * 0.8,
    };
    let a = w0;
    let b = simulateDay(w0, [cut]).world;
    a = simulateDay(a, []).world;
    for (let i = 0; i < 5; i++) {
      a = simulateDay(a, []).world;
      b = simulateDay(b, []).world;
    }
    expect(nl(b).politics.bureaucracy).toBeGreaterThan(nl(a).politics.bureaucracy + 2);
  });

  it('daalt door regels te schrappen', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    const r = simulateDay(w0, [{ type: 'changeBureaucracy', countryId: 'NLD', direction: 'down' }]);
    expect(nl(r.world).politics.bureaucracy).toBeLessThan(nl(w0).politics.bureaucracy - 4);
  });
});

describe('incidenten', () => {
  it('gebeuren alleen bij een te lage of te hoge bureaucratie', () => {
    expect(incidentChance(50)).toBe(0);
    expect(incidentChance(10)).toBeGreaterThan(0);
    expect(incidentChance(95)).toBeGreaterThan(0);
    expect(strikeChance(50)).toBe(0);
    expect(strikeChance(10)).toBeGreaterThan(0);
  });

  it('komen voor bij chaos, en zijn gelijk bij dezelfde seed', () => {
    const run = (seed: number) => {
      let w = createInitialWorld(seed, ['NLD']);
      nl(w).politics.bureaucracy = 0;
      const kinds: string[] = [];
      for (let i = 0; i < 30; i++) {
        nl(w).politics.bureaucracy = 0;
        const r = simulateDay(w, []);
        for (const e of r.report.events) if (e.type === 'incident') kinds.push(e.incident);
        w = r.world;
      }
      return kinds;
    };
    expect(run(5).length).toBeGreaterThan(0);
    expect(run(5)).toEqual(run(5));
    expect(run(5)).not.toEqual(run(6));
  });
});

describe('lage populariteit', () => {
  it('geeft onrust in de economie en een braindrain', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    for (const r of nl(w0).regions) for (const id of GROUP_IDS) r.groups[id].satisfaction = 2;
    nl(w0).politics.popularity = 2;
    expect(growthCauses(nl(w0)).some((c) => c.kind === 'unrest')).toBe(true);
    const { world, report } = simulateDay(w0, []);
    expect(report.events.some((e) => e.type === 'brainDrain')).toBe(true);
    expect(countryGroupSize(nl(world), 'entrepreneurs')).toBeLessThan(
      countryGroupSize(nl(w0), 'entrepreneurs'),
    );
  });
});
