import { describe, expect, it } from 'vitest';
import { createInitialWorld, createNetherlands } from '../data/initialWorld';
import type { Action } from './actions';
import { countryGdp, countryGroupSatisfaction } from './aggregate';
import { MAX_SATISFACTION_EFFECT_PER_WISH, SATISFACTION_ADJUSTMENT, START_WISHES } from './balance';
import { softCap } from './economy';
import { countrySatisfactionTarget, satisfactionTarget } from './satisfaction';
import { simulateDay } from './simulateDay';
import { GROUP_IDS, TAX_IDS } from './types';
import type { WorldState } from './types';

const nl = (w: WorldState) => w.countries[0]!;

function run(days: number, actions: Action[] = []): WorldState {
  let w = createInitialWorld(1);
  // Genoeg politiek vermogen, zodat ook grote besluiten doorgaan.
  w.countries[0]!.politics.capital = 1e6;
  for (let i = 0; i < days; i++) w = simulateDay(w, i === 0 ? actions : []).world;
  return w;
}

/** Doeltevredenheid zonder het effect van de hoge startinflatie. */
function targetWithoutInflation(country: ReturnType<typeof createNetherlands>, group: (typeof GROUP_IDS)[number]) {
  country.economy.inflation = 0.02;
  return countrySatisfactionTarget(country, group).target;
}

describe('doeltevredenheid', () => {
  it('is gelijk aan de basis als alles normaal is', () => {
    for (const group of GROUP_IDS) {
      expect(targetWithoutInflation(createNetherlands(), group)).toBeCloseTo(
        START_WISHES[group].base,
        10,
      );
    }
  });

  it('daalt door de hoge inflatie bij de start, met inflatie als oorzaak', () => {
    const { target, causes } = countrySatisfactionTarget(createNetherlands(), 'elderly');
    expect(target).toBeLessThan(START_WISHES.elderly.base);
    expect(causes.map((c) => c.factor.kind)).toEqual(['inflation']);
  });

  it('stijgt voor armen bij hogere uitkeringen, en niet voor ondernemers', () => {
    const country = createNetherlands();
    country.policy.spending.benefits *= 1.1;
    expect(targetWithoutInflation(country, 'poor')).toBeCloseTo(START_WISHES.poor.base + 6, 0);
    expect(targetWithoutInflation(country, 'entrepreneurs')).toBeCloseTo(
      START_WISHES.entrepreneurs.base,
      10,
    );
  });

  it('daalt voor ondernemers bij een hogere winstbelasting', () => {
    const country = createNetherlands();
    country.policy.taxes.corporate += 0.05;
    expect(targetWithoutInflation(country, 'entrepreneurs')).toBeLessThan(
      START_WISHES.entrepreneurs.base - 5,
    );
  });

  it('verschilt per provincie door de werkloosheid', () => {
    const country = createNetherlands();
    country.regions[0]!.economy.unemploymentRate += 0.02;
    const [first, second] = country.regions;
    expect(satisfactionTarget(country, first!, 'middle').target).toBeLessThan(
      satisfactionTarget(country, second!, 'middle').target,
    );
  });

  it('beperkt het effect van één wens', () => {
    const country = createNetherlands();
    country.policy.spending.benefits = 0;
    const cause = countrySatisfactionTarget(country, 'poor').causes.find(
      (c) => c.factor.kind === 'spending',
    );
    expect(cause!.value).toBeGreaterThanOrEqual(-MAX_SATISFACTION_EFFECT_PER_WISH);
  });

  it('volgt de wensen in de state, zodat die kunnen veranderen', () => {
    const country = createNetherlands();
    country.economy.inflation = 0.02;
    country.policy.spending.police *= 1.2;
    const before = countrySatisfactionTarget(country, 'students').target;
    country.wishes.students.wishes.push({ factor: { kind: 'spending', category: 'police' }, weight: 0.5 });
    // 20% meer politie × 0,5 punt = 10 punten, afgevlakt.
    const expected = before + softCap(10, MAX_SATISFACTION_EFFECT_PER_WISH);
    expect(countrySatisfactionTarget(country, 'students').target).toBeCloseTo(expected, 6);
  });
});

describe('tevredenheid in simulateDay', () => {
  it('beweegt per speldag een vast deel richting het doel', () => {
    const world = createInitialWorld(1);
    const { world: next, report } = simulateDay(world, []);
    const g = report.satisfaction[0]!.groups.poor;
    expect(g.after - g.before).toBeCloseTo(
      SATISFACTION_ADJUSTMENT * (g.target - g.before),
      1,
    );
    expect(countryGroupSatisfaction(nl(next), 'poor')).toBeCloseTo(g.after, 10);
  });

  it('herstelt als de inflatie terug is op 2%', () => {
    const country = nl(run(120));
    expect(countryGroupSatisfaction(country, 'elderly')).toBeCloseTo(START_WISHES.elderly.base, 0);
  });

  it('daalt voor de middenklasse als de inkomstenbelasting fors omhoog gaat', () => {
    const before = countryGroupSatisfaction(nl(run(12)), 'middle');
    const after = countryGroupSatisfaction(
      nl(run(12, [{ type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: 0.47 }])),
      'middle',
    );
    expect(after).toBeLessThan(before - 10);
  });

  it('blijft tussen 0 en 100, ook bij extreem beleid', () => {
    const actions: Action[] = TAX_IDS.map((tax) => ({ type: 'setTaxRate', countryId: 'NLD', tax, value: 0 }));
    const country = nl(run(60, actions));
    for (const region of country.regions) {
      for (const group of GROUP_IDS) {
        const s = region.groups[group].satisfaction;
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(100);
      }
    }
    expect(countryGdp(country)).toBeGreaterThan(0);
  });
});
