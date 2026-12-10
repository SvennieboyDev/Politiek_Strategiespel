import { describe, expect, it } from 'vitest';
import { createInitialWorld, createNetherlands } from '../data/initialWorld';
import { NL_TAX_REVENUE } from '../data/netherlandsBudget';
import { countryGdp } from './aggregate';
import { YEARS_PER_GAME_DAY } from './balance';
import { computeBudget } from './budget';
import { simulateDay } from './simulateDay';
import { TAX_IDS } from './types';

describe('computeBudget', () => {
  it('levert bij de start precies de opbrengsten van 2023 op', () => {
    const budget = computeBudget(createNetherlands());
    for (const tax of TAX_IDS) {
      expect(budget.taxRevenue[tax], tax).toBeCloseTo(NL_TAX_REVENUE[tax], 0);
    }
  });

  it('start met een klein tekort, zoals in 2023 (rond -0,3% bbp)', () => {
    const nl = createNetherlands();
    const share = computeBudget(nl).balance / countryGdp(nl);
    expect(share).toBeLessThan(0);
    expect(share).toBeGreaterThan(-0.01);
  });

  it('rekent rente over de staatsschuld', () => {
    const nl = createNetherlands();
    expect(computeBudget(nl).interest).toBeCloseTo(nl.economy.debt * nl.economy.interestRate, 0);
  });

  it('laat de opbrengst evenredig meegroeien met het tarief', () => {
    const nl = createNetherlands();
    const before = computeBudget(nl).taxRevenue.vat;
    nl.policy.taxes.vat *= 1.1;
    expect(computeBudget(nl).taxRevenue.vat).toBeCloseTo(before * 1.1, 0);
  });

  it('telt inkomsten en uitgaven correct op', () => {
    const b = computeBudget(createNetherlands());
    expect(b.balance).toBeCloseTo(b.totalRevenue - b.totalSpending, 0);
  });
});

describe('begroting in simulateDay', () => {
  const world = createInitialWorld(1);

  it('verhoogt de staatsschuld met het tekort van één speldag', () => {
    const { world: next, report } = simulateDay(world, []);
    // De begroting wordt afgerekend na de economie van die dag (dus met het nieuwe bbp).
    const budget = report.budgets[0]!.budget;
    const expected = world.countries[0]!.economy.debt - budget.balance * YEARS_PER_GAME_DAY;
    expect(next.countries[0]!.economy.debt).toBeCloseTo(expected, 0);
    expect(report.budgets[0]!.debtBefore).toBe(world.countries[0]!.economy.debt);
    expect(report.budgets[0]!.debtAfter).toBe(next.countries[0]!.economy.debt);
    expect(next.countries[0]!.economy.debt).toBeGreaterThan(world.countries[0]!.economy.debt);
  });

  it('rekent met de besluiten van die dag: hogere belasting geeft een overschot', () => {
    const { world: next, report } = simulateDay(world, [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'income', value: 0.45 },
    ]);
    expect(report.budgets[0]!.balanceToday).toBeGreaterThan(0);
    expect(next.countries[0]!.economy.debt).toBeLessThan(world.countries[0]!.economy.debt);
  });

  it('laat de schuld over meerdere dagen oplopen bij een tekort', () => {
    let w = world;
    const debts: number[] = [];
    for (let i = 0; i < 3; i++) {
      w = simulateDay(w, []).world;
      debts.push(w.countries[0]!.economy.debt);
    }
    expect(debts[1]!).toBeGreaterThan(debts[0]!);
    expect(debts[2]!).toBeGreaterThan(debts[1]!);
  });
});
