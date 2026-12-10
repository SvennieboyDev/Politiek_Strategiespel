import { describe, expect, it } from 'vitest';
import { createInitialWorld, createNetherlands } from '../data/initialWorld';
import type { Action } from './actions';
import { countryGdp, countryUnemploymentRate } from './aggregate';
import {
  INFLATION_ANCHOR,
  MAX_GROWTH_EFFECT_PER_LEVER,
  TAX_LIMITS,
  TREND_GROWTH,
} from './balance';
import { growthCauses, softCap, updateEconomy } from './economy';
import { simulateDay } from './simulateDay';
import { TAX_IDS } from './types';
import type { WorldState } from './types';

const nl = (w: WorldState) => w.countries[0]!;

function run(days: number, actions: Action[] = []): WorldState {
  let w = createInitialWorld(1, ['NLD']);
  // Genoeg politiek vermogen, zodat ook grote besluiten doorgaan.
  w.countries[0]!.politics.capital = 1e6;
  for (let i = 0; i < days; i++) w = simulateDay(w, i === 0 ? actions : []).world;
  return w;
}

describe('softCap', () => {
  it('laat kleine effecten bijna gelijk en kapt grote af', () => {
    expect(softCap(0.001, 0.01)).toBeCloseTo(0.001, 5);
    expect(softCap(1, 0.01)).toBeLessThanOrEqual(0.01);
    expect(softCap(-1, 0.01)).toBeGreaterThanOrEqual(-0.01);
  });
});

describe('groei', () => {
  it('volgt bij ongewijzigd beleid precies de trend', () => {
    expect(growthCauses(createNetherlands())).toEqual([{ kind: 'trend', value: TREND_GROWTH }]);
  });

  it('daalt bij hogere inkomstenbelasting, met de belasting als oorzaak', () => {
    const country = createNetherlands();
    country.policy.taxes.income += 0.1;
    const causes = growthCauses(country);
    const income = causes.find((c) => c.kind === 'tax' && c.tax === 'income');
    expect(income?.value).toBeCloseTo(-0.004, 3);
  });

  it('stijgt bij meer geld voor infrastructuur', () => {
    const country = createNetherlands();
    country.policy.spending.infrastructure += 0.01 * countryGdp(country);
    const total = growthCauses(country).reduce((s, c) => s + c.value, 0);
    expect(total).toBeGreaterThan(TREND_GROWTH);
  });

  it('blijft per regelaar binnen het maximum, ook bij extreme tarieven', () => {
    const country = createNetherlands();
    for (const tax of TAX_IDS) country.policy.taxes[tax] = TAX_LIMITS[tax].max;
    for (const c of growthCauses(country)) {
      if (c.kind === 'tax') expect(c.value).toBeGreaterThanOrEqual(-MAX_GROWTH_EFFECT_PER_LEVER);
    }
  });

  it('wordt geremd door een hoge staatsschuld', () => {
    const country = createNetherlands();
    country.economy.debt = 1.2 * countryGdp(country);
    expect(growthCauses(country).some((c) => c.kind === 'debt' && c.value < 0)).toBe(true);
  });

  it('laat het bbp met één maand trendgroei toenemen', () => {
    const country = createNetherlands();
    const before = countryGdp(country);
    const report = updateEconomy(country, structuredClone(country.policy));
    expect(report.gdpAfter / before).toBeCloseTo((1 + TREND_GROWTH) ** (1 / 12), 10);
    expect(report.gdpAfter).toBeCloseTo(countryGdp(country), 0);
  });
});

describe('werkloosheid', () => {
  it('blijft gelijk als de economie op de trend groeit', () => {
    const w = run(12);
    expect(countryUnemploymentRate(nl(w))).toBeCloseTo(
      countryUnemploymentRate(createNetherlands()),
      10,
    );
  });

  it('stijgt als de groei achterblijft', () => {
    const w = run(12, [{ type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: 0.5 }]);
    expect(countryUnemploymentRate(nl(w))).toBeGreaterThan(
      countryUnemploymentRate(createNetherlands()),
    );
  });
});

describe('inflatie', () => {
  it('beweegt bij de start van 3,8% naar het ECB-doel van 2%', () => {
    const after1 = nl(run(1)).economy.inflation;
    const after60 = nl(run(60)).economy.inflation;
    expect(after1).toBeLessThan(0.038);
    expect(after60).toBeCloseTo(INFLATION_ANCHOR, 2);
  });

  it('springt omhoog door een btw-verhoging en zakt daarna weer', () => {
    const base = nl(run(1)).economy.inflation;
    const vat: Action[] = [{ type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: 0.25 }];
    const day1 = nl(run(1, vat)).economy.inflation;
    const day12 = nl(run(12, vat)).economy.inflation;
    expect(day1 - base).toBeGreaterThan(0.02);
    expect(day12).toBeLessThan(day1);
  });
});

describe('rente', () => {
  it('blijft gelijk bij een gezonde schuld', () => {
    expect(nl(run(12)).economy.interestRate).toBeCloseTo(0.015, 10);
  });

  it('loopt langzaam op bij een hoge schuld', () => {
    let w = createInitialWorld(1, ['NLD']);
    nl(w).economy.debt = 1.2 * countryGdp(nl(w));
    const start = nl(w).economy.interestRate;
    for (let i = 0; i < 12; i++) w = simulateDay(w, []).world;
    expect(nl(w).economy.interestRate).toBeGreaterThan(start);
  });
});

describe('indexatie', () => {
  it('houdt de uitgaven als aandeel van het bbp gelijk bij ongewijzigd beleid', () => {
    const start = createNetherlands();
    const country = nl(run(12));
    expect(country.policy.spending.healthcare / countryGdp(country)).toBeCloseTo(
      start.policy.spending.healthcare / countryGdp(start),
      12,
    );
  });
});

describe('oorzaken', () => {
  it('bevatten geen rekenruis na een jaar ongewijzigd beleid', () => {
    expect(growthCauses(nl(run(12)))).toEqual([{ kind: 'trend', value: TREND_GROWTH }]);
  });
});

describe('lange termijn', () => {
  it('blijft na 10 jaar ongewijzigd beleid realistisch', () => {
    const w = run(120);
    const growth = countryGdp(nl(w)) / countryGdp(createNetherlands());
    expect(growth).toBeCloseTo(1.015 ** 10, 2);
    expect(nl(w).economy.inflation).toBeCloseTo(INFLATION_ANCHOR, 2);
  });

  it('geeft ook bij extreem beleid geldige getallen', () => {
    const actions: Action[] = TAX_IDS.map((tax) => ({
      type: 'setTaxRate',
      countryId: 'NLD',
      tax,
      value: 0,
    }));
    const w = run(120, actions);
    const country = nl(w);
    expect(Number.isFinite(countryGdp(country))).toBe(true);
    expect(Number.isFinite(country.economy.debt)).toBe(true);
    for (const r of country.regions) {
      expect(r.economy.unemploymentRate).toBeGreaterThanOrEqual(0.01);
    }
  });
});
