import { describe, expect, it } from 'vitest';
import { createNetherlands } from '../data/initialWorld';
import type { Action } from '../sim/actions';
import { toggleAction, upsertAction } from './pendingActions';

const nl = createNetherlands();
const vat = (value: number): Action => ({ type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value });
const fund = (amount: number): Action => ({
  type: 'fundProject',
  countryId: 'NLD',
  projectId: 'lelylijn',
  amount,
});

describe('upsertAction', () => {
  it('houdt per regelaar alleen de laatste actie', () => {
    let pending = upsertAction([], vat(0.22), nl);
    pending = upsertAction(pending, fund(10), nl);
    pending = upsertAction(pending, vat(0.23), nl);
    expect(pending).toEqual([fund(10), vat(0.23)]);
  });

  it('verwijdert de actie als er niets meer verandert', () => {
    expect(upsertAction([vat(0.22)], vat(nl.policy.taxes.vat), nl)).toEqual([]);
    expect(upsertAction([fund(10)], fund(0), nl)).toEqual([]);
  });
});

describe('toggleAction', () => {
  it('zet een knop aan en weer uit', () => {
    const a: Action = { type: 'changeBureaucracy', countryId: 'NLD', direction: 'down' };
    expect(toggleAction(toggleAction([], a), a)).toEqual([]);
    expect(toggleAction([], a)).toEqual([a]);
  });
});
