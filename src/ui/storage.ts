// Opslag van het spel in localStorage. Bij een nieuwe versie van de state
// begint het spel opnieuw, zodat een oud bestand niets kan breken.

import type { DayReport } from '../sim/report';
import type { WorldState } from '../sim/types';

const KEY = 'politiek-strategiespel';
const VERSION = 2;

export interface SavedGame {
  world: WorldState;
  report: DayReport | null;
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function loadGame(store: KeyValueStore = localStorage): SavedGame | null {
  try {
    const raw = store.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { version?: number } & Partial<SavedGame>;
    if (data.version !== VERSION || !data.world || !Array.isArray(data.world.countries)) {
      return null;
    }
    return { world: data.world, report: data.report ?? null };
  } catch {
    return null;
  }
}

export function saveGame(game: SavedGame, store: KeyValueStore = localStorage): void {
  store.setItem(KEY, JSON.stringify({ version: VERSION, ...game }));
}

export function clearGame(store: KeyValueStore = localStorage): void {
  store.removeItem(KEY);
}
