import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../data/initialWorld';
import { NL_POLICY } from '../data/netherlandsPolicy';
import type { Action } from './actions';
import { TAX_LIMITS } from './balance';
import { maxSpending, simulateDay } from './simulateDay';
import { SPENDING_IDS, TAX_IDS } from './types';

const world = createInitialWorld(1, ['NLD']);
const nl = () => world.countries[0]!;

describe('simulateDay', () => {
  it('gaat een dag verder en rapporteert de doorgerekende dag', () => {
    const result = simulateDay(world, []);
    expect(result.world.day).toBe(2);
    expect(result.report.day).toBe(1);
    expect(result.report.events).toEqual([]);
  });

  it('wijzigt de invoer nooit', () => {
    const before = structuredClone(world);
    simulateDay(world, [{ type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: 0.25 }]);
    expect(world).toEqual(before);
  });

  it('is deterministisch', () => {
    const actions: Action[] = [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: 0.4 },
      { type: 'setSpending', countryId: 'NLD', category: 'police', value: 8e9 },
    ];
    expect(simulateDay(world, actions)).toEqual(simulateDay(world, actions));
  });

  it('past een belastingtarief aan en meldt van-naar', () => {
    const { world: next, report } = simulateDay(world, [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: 0.4 },
    ]);
    expect(next.countries[0]!.policy.taxes.income).toBe(0.4);
    expect(report.events).toEqual([
      { type: 'taxChanged', countryId: 'NLD', tax: 'income', from: 0.3693, to: 0.4 },
    ]);
  });

  it('past een uitgavenpost aan en meldt van-naar', () => {
    const { world: next, report } = simulateDay(world, [
      { type: 'setSpending', countryId: 'NLD', category: 'education', value: 50e9 },
    ]);
    // Na het besluit groeit de post nog één maand mee met de economie (indexatie).
    const indexed = 50e9 * (next.countries[0]!.economy.growthRate + 1) ** (1 / 12);
    expect(next.countries[0]!.policy.spending.education).toBeCloseTo(indexed, 0);
    expect(report.events[0]).toEqual({
      type: 'spendingChanged',
      countryId: 'NLD',
      category: 'education',
      from: 47e9,
      to: 50e9,
    });
  });

  it('laat bij twee acties op dezelfde regelaar de laatste winnen', () => {
    const { world: next } = simulateDay(world, [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: 0.19 },
      { type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: 0.23 },
    ]);
    expect(next.countries[0]!.policy.taxes.vat).toBe(0.23);
  });

  it('weigert acties voor een onbekend land', () => {
    const action: Action = { type: 'setTaxRate', countryId: 'xx', tax: 'vat', value: 0.2 };
    const { world: next, report } = simulateDay(world, [action]);
    expect(report.events).toEqual([{ type: 'actionRejected', action, reason: 'unknownCountry' }]);
    expect(next).toEqual(simulateDay(world, []).world);
  });

  it('weigert waarden buiten het toegestane bereik', () => {
    const bad: Action[] = [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: TAX_LIMITS.vat.max + 0.01 },
      { type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: -0.1 },
      { type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: Number.NaN },
      { type: 'setSpending', countryId: 'NLD', category: 'police', value: -1 },
      { type: 'setSpending', countryId: 'NLD', category: 'police', value: maxSpending(nl()) + 1 },
    ];
    const { world: next, report } = simulateDay(world, bad);
    expect(report.events.every((e) => e.type === 'actionRejected')).toBe(true);
    expect(next).toEqual(simulateDay(world, []).world);
  });

  it('levert JSON-serialiseerbare uitvoer', () => {
    const result = simulateDay(world, [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'wealth', value: 0.015 },
    ]);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });
});

describe('startbeleid Nederland', () => {
  it('valt binnen de grenzen uit balance.ts', () => {
    for (const id of TAX_IDS) {
      expect(NL_POLICY.taxes[id], id).toBeGreaterThanOrEqual(TAX_LIMITS[id].min);
      expect(NL_POLICY.taxes[id], id).toBeLessThanOrEqual(TAX_LIMITS[id].max);
    }
    for (const id of SPENDING_IDS) {
      expect(NL_POLICY.spending[id], id).toBeGreaterThan(0);
      expect(NL_POLICY.spending[id], id).toBeLessThanOrEqual(maxSpending(nl()));
    }
  });
});
