import { describe, expect, it } from 'vitest';
import { PROFILES } from '../data/europe/profiles';
import { createInitialWorld } from '../data/initialWorld';
import map from '../data/map/europe.json';
import type { Action } from './actions';
import { countryGdp, countryPopulation } from './aggregate';
import { allBotActions, botActions } from './bots';
import { sanctionEffect } from './diplomacy';
import { attractiveness } from './migration';
import { simulateDay } from './simulateDay';
import type { WorldState } from './types';

const world = createInitialWorld(7);
const find = (w: WorldState, id: string) => w.countries.find((c) => c.id === id)!;

describe('Europa', () => {
  it('heeft 42 landen, met Nederland als land van de speler', () => {
    expect(world.countries).toHaveLength(42);
    expect(world.playerCountryId).toBe('NLD');
  });

  it('telt per land op tot de bevolking en het bbp uit de startdata', () => {
    for (const p of PROFILES) {
      const c = find(world, p.id);
      expect(countryPopulation(c) / p.population, p.id).toBeCloseTo(1, 1);
      expect(countryGdp(c) / p.gdp, p.id).toBeCloseTo(1, 1);
    }
  });

  it('heeft voor elke regio een vorm op de kaart, met unieke ids', () => {
    const ids = world.countries.flatMap((c) => c.regions.map((r) => r.id));
    expect(new Set(ids).size).toBe(ids.length);
    const onMap = new Set(map.regions.map((r) => r.id));
    for (const id of ids) expect(onMap.has(id), id).toBe(true);
  });

  it('heeft steden met inwoners, en een hoofdstad per land', () => {
    for (const c of world.countries) {
      const cities = c.regions.flatMap((r) => r.cities);
      expect(cities.length, c.id).toBeGreaterThan(0);
      expect(cities.some((x) => x.capital), c.id).toBe(true);
    }
  });

  it('begint met de echte sancties, zonder dat de groei daardoor verandert', () => {
    expect(find(world, 'NLD').sanctions).toContain('RUS');
    expect(find(world, 'RUS').relations.UKR).toBeLessThanOrEqual(-80);
    const rus = find(world, 'RUS');
    expect(sanctionEffect(world, rus)).toBeLessThan(0);
    expect(rus.economy.reference.sanctionEffect).toBe(sanctionEffect(world, rus));
  });
});

describe('diplomatie', () => {
  it('relaties verbeteren maakt het andere land vriendelijker', () => {
    const before = find(world, 'DEU').relations.NLD!;
    const action: Action = { type: 'improveRelations', countryId: 'NLD', target: 'DEU' };
    const { world: w } = simulateDay(world, [action]);
    expect(find(w, 'DEU').relations.NLD).toBeGreaterThan(before);
  });

  it('sancties verslechteren de relatie en raken de economie van het doelwit', () => {
    const action: Action = { type: 'setSanctions', countryId: 'NLD', target: 'BEL', active: true };
    const { world: w, report } = simulateDay(world, [action]);
    expect(find(w, 'NLD').sanctions).toContain('BEL');
    expect(find(w, 'BEL').relations.NLD).toBeLessThan(find(world, 'BEL').relations.NLD!);
    const bel = report.economies.find((e) => e.countryId === 'BEL')!;
    expect(bel.growthCauses.some((c) => c.kind === 'sanctions' && c.value < 0)).toBe(true);
  });

  it('weigert diplomatie met een onbekend land', () => {
    const action: Action = { type: 'improveRelations', countryId: 'NLD', target: 'XXX' };
    expect(simulateDay(world, [action]).report.events[0]).toMatchObject({ reason: 'unknownCountry' });
  });
});

describe('migratie', () => {
  it('trekt mensen naar aantrekkelijkere landen, de totale bevolking blijft gelijk', () => {
    const total = (w: WorldState) => w.countries.reduce((s, c) => s + countryPopulation(c), 0);
    const { world: w, report } = simulateDay(world, []);
    const moves = report.events.filter((e) => e.type === 'migration');
    expect(moves.length).toBeGreaterThan(0);
    for (const m of moves) {
      if (m.type !== 'migration') continue;
      expect(attractiveness(find(world, m.to))).toBeGreaterThan(attractiveness(find(world, m.from)));
    }
    // Alleen braindrain kan mensen uit de wereld laten verdwijnen; die is er bij de start niet.
    expect(total(w)).toBe(total(world));
  });
});

describe('bots', () => {
  it('besturen hun land met besluiten die ze kunnen betalen', () => {
    const actions = allBotActions(world, ['NLD']);
    expect(actions.length).toBeGreaterThan(0);
    expect(actions.every((a) => a.countryId !== 'NLD')).toBe(true);
    const { report } = simulateDay(world, actions);
    expect(report.events.filter((e) => e.type === 'actionRejected')).toEqual([]);
  });

  it('zijn deterministisch', () => {
    expect(botActions(world, 'DEU')).toEqual(botActions(world, 'DEU'));
  });
});
