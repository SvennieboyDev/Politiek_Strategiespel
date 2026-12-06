// Seeded random generator (mulberry32). Puur: de toestand zit in de WorldState,
// en elke trekking geeft een nieuwe toestand terug. Nooit Math.random() gebruiken.

export interface RandomResult {
  /** Getal in [0, 1). */
  value: number;
  /** De nieuwe toestand, die terug in de state moet. */
  state: number;
}

/** Maakt van een willekeurige seed een geldige begintoestand (32-bit unsigned). */
export function seedToState(seed: number): number {
  return seed >>> 0;
}

export function nextRandom(state: number): RandomResult {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: next };
}
