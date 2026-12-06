import { describe, expect, it } from 'vitest';
import { nextRandom, seedToState } from './random';

describe('seeded random', () => {
  it('geeft dezelfde reeks voor dezelfde seed', () => {
    const draw = (seed: number) => {
      let state = seedToState(seed);
      const values: number[] = [];
      for (let i = 0; i < 5; i++) {
        const r = nextRandom(state);
        values.push(r.value);
        state = r.state;
      }
      return values;
    };
    expect(draw(123)).toEqual(draw(123));
    expect(draw(123)).not.toEqual(draw(124));
  });

  it('geeft waarden in [0, 1)', () => {
    let state = seedToState(1);
    for (let i = 0; i < 1000; i++) {
      const r = nextRandom(state);
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.value).toBeLessThan(1);
      state = r.state;
    }
  });
});
