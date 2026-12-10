import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../data/initialWorld';
import type { Action } from './actions';
import { actionCost } from './capital';
import { computeBudget } from './budget';
import { countrySatisfactionTarget } from './satisfaction';
import { simulateDay } from './simulateDay';
import type { LawId, WorldState } from './types';

const nl = (w: WorldState) => w.countries.find((c) => c.id === 'NLD')!;
const law = (l: LawId, value: number, countryId = 'NLD'): Action => ({ type: 'setLaw', countryId, law: l, value });

describe('wetten', () => {
  it('veranderen na een besluit en kosten politiek vermogen', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    const { world, report } = simulateDay(w0, [law('softDrugs', 2)]);
    expect(nl(world).laws.softDrugs).toBe(2);
    expect(report.events[0]).toMatchObject({ type: 'lawChanged', law: 'softDrugs', from: 1, to: 2 });
    expect(report.politics[0]!.capitalSpent).toBeGreaterThan(0);
  });

  it('weigeren ongeldige opties en wetten die al zo zijn', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    const { report } = simulateDay(w0, [law('softDrugs', 5), law('softDrugs', 1)]);
    expect(report.events[0]).toMatchObject({ reason: 'outOfRange' });
    expect(report.events[1]).toMatchObject({ reason: 'noChange' });
  });

  it('kosten meer als ze tegen de publieke opinie ingaan', () => {
    const w = createInitialWorld(1, ['NLD']);
    // Nederland is progressief: het homohuwelijk afschaffen is duurder dan softdrugs legaliseren.
    const against = actionCost(nl(w), law('samesexMarriage', 1));
    const along = actionCost(nl(w), law('softDrugs', 2));
    expect(against).toBeGreaterThan(along);
  });

  it('maken groepen tevredener of ontevredener, afhankelijk van hun wensen', () => {
    const target = (w: WorldState, g: 'students' | 'elderly') => countrySatisfactionTarget(nl(w), g).target;
    const a = createInitialWorld(1, ['NLD']);
    const e0 = target(a, 'elderly');
    nl(a).laws.retirementAge = 2; // pensioen op 70
    expect(target(a, 'elderly')).toBeLessThan(e0);
    const b = createInitialWorld(1, ['NLD']);
    const s0 = target(b, 'students');
    nl(b).laws.tuition = 0; // gratis studeren
    expect(target(b, 'students')).toBeGreaterThan(s0);
  });

  it('hebben gevolgen voor de begroting', () => {
    const w = createInitialWorld(1, ['NLD']);
    const before = computeBudget(nl(w)).totalSpending;
    nl(w).laws.retirementAge = 2;
    expect(computeBudget(nl(w)).totalSpending).toBeLessThan(before);
  });

  it('verschuiven de natuurlijke werkloosheid (minimumloon)', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    const u0 = nl(w0).regions[0]!.economy.naturalUnemploymentRate;
    const { world } = simulateDay(w0, [law('minimumWage', 0)]);
    expect(nl(world).regions[0]!.economy.naturalUnemploymentRate).toBeLessThan(u0);
  });

  it('laten de opinie langzaam meebewegen', () => {
    const w0 = createInitialWorld(1, ['NLD']);
    nl(w0).politics.capital = 1e6;
    let w = simulateDay(w0, [law('softDrugs', 2)]).world;
    const o1 = nl(w).opinion.softDrugs;
    for (let i = 0; i < 12; i++) w = simulateDay(w, []).world;
    expect(nl(w).opinion.softDrugs).toBeGreaterThan(o1);
  });
});
