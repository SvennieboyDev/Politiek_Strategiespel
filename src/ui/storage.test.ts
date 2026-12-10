import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../data/initialWorld';
import { simulateDay } from '../sim/simulateDay';
import { clearGame, loadGame, saveGame } from './storage';

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('opslag', () => {
  it('bewaart en laadt het spel ongewijzigd', () => {
    const store = memoryStore();
    const { world, report } = simulateDay(createInitialWorld(1), []);
    saveGame({ world, report }, store);
    expect(loadGame(store)).toEqual({ world, report });
  });

  it('negeert kapotte of verouderde opslag', () => {
    const store = memoryStore();
    store.setItem('politiek-strategiespel', '{kapot');
    expect(loadGame(store)).toBeNull();
    store.setItem('politiek-strategiespel', JSON.stringify({ version: 0, world: {} }));
    expect(loadGame(store)).toBeNull();
  });

  it('kan een nieuw spel beginnen', () => {
    const store = memoryStore();
    saveGame({ world: createInitialWorld(1), report: null }, store);
    clearGame(store);
    expect(loadGame(store)).toBeNull();
  });
});
