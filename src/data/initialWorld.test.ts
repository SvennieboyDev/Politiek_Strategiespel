import { describe, expect, it } from 'vitest';
import { START_SATISFACTION } from '../sim/balance';
import {
  countryGdp,
  countryGroupSatisfaction,
  countryGroupSize,
  countryPopulation,
  countryUnemploymentRate,
  regionPopulation,
} from '../sim/aggregate';
import { GROUP_IDS } from '../sim/types';
import { createInitialWorld, createNetherlands, distributeInteger } from './initialWorld';
import { NL_PROVINCES } from './netherlands';

describe('startdata Nederland', () => {
  it('heeft 12 provincies met unieke ids', () => {
    expect(NL_PROVINCES).toHaveLength(12);
    expect(new Set(NL_PROVINCES.map((p) => p.id)).size).toBe(12);
  });

  it('heeft groepsaandelen die per provincie optellen tot 1', () => {
    for (const p of NL_PROVINCES) {
      const total = GROUP_IDS.reduce((s, id) => s + p.groupShares[id], 0);
      expect(total, p.name).toBeCloseTo(1, 10);
    }
  });

  it('telt op tot de CBS-bevolking van 1 januari 2023', () => {
    expect(countryPopulation(createNetherlands())).toBe(17_811_291);
  });

  it('behoudt de bevolking per provincie exact (kinderen + groepen)', () => {
    const nl = createNetherlands();
    nl.regions.forEach((region, i) => {
      expect(regionPopulation(region)).toBe(NL_PROVINCES[i]!.population);
    });
  });

  it('geeft realistische landcijfers', () => {
    const nl = createNetherlands();
    const population = countryPopulation(nl);
    const gdp = countryGdp(nl);
    expect(gdp).toBeGreaterThan(1_000e9);
    expect(gdp).toBeLessThan(1_100e9);
    expect(countryUnemploymentRate(nl)).toBeGreaterThan(0.033);
    expect(countryUnemploymentRate(nl)).toBeLessThan(0.039);
    // Ongeveer 3,4 mln ouderen en 0,7 mln studenten.
    expect(countryGroupSize(nl, 'elderly') / 1e6).toBeCloseTo(3.4, 0);
    expect(countryGroupSize(nl, 'students') / 1e6).toBeCloseTo(0.7, 0);
    // Middenklasse is de grootste groep.
    for (const id of GROUP_IDS) {
      expect(countryGroupSize(nl, 'middle')).toBeGreaterThanOrEqual(countryGroupSize(nl, id));
    }
    expect(population).toBeGreaterThan(0);
  });

  it('start elke groep met de tevredenheid uit balance.ts', () => {
    const nl = createNetherlands();
    for (const id of GROUP_IDS) {
      expect(countryGroupSatisfaction(nl, id)).toBeCloseTo(START_SATISFACTION[id], 10);
    }
  });
});

describe('distributeInteger', () => {
  it('verdeelt precies het totaal, ook bij afronding', () => {
    const shares = { poor: 1, middle: 1, entrepreneurs: 1, elderly: 0, students: 0 };
    const result = distributeInteger(10, shares);
    expect(GROUP_IDS.reduce((s, id) => s + result[id], 0)).toBe(10);
    expect(result).toEqual({ poor: 4, middle: 3, entrepreneurs: 3, elderly: 0, students: 0 });
  });
});

describe('createInitialWorld', () => {
  it('is serialiseerbaar naar JSON zonder verlies', () => {
    const world = createInitialWorld(42);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });

  it('is deterministisch voor dezelfde seed', () => {
    expect(createInitialWorld(7)).toEqual(createInitialWorld(7));
    expect(createInitialWorld(7).day).toBe(1);
  });
});
