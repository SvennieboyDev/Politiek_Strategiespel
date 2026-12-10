import { describe, expect, it } from 'vitest';
import { NL_POLICY } from '../data/netherlandsPolicy';
import type { Action } from '../sim/actions';
import { upsertAction } from './pendingActions';

const vat = (value: number): Action => ({ type: 'setTaxRate', countryId: 'nl', tax: 'vat', value });
const police = (value: number): Action => ({
  type: 'setSpending',
  countryId: 'nl',
  category: 'police',
  value,
});

describe('upsertAction', () => {
  it('houdt per regelaar alleen de laatste actie', () => {
    let pending = upsertAction([], vat(0.22), NL_POLICY);
    pending = upsertAction(pending, police(8e9), NL_POLICY);
    pending = upsertAction(pending, vat(0.23), NL_POLICY);
    expect(pending).toEqual([police(8e9), vat(0.23)]);
  });

  it('verwijdert de actie als de regelaar terug op de huidige waarde staat', () => {
    const pending = upsertAction([vat(0.22)], vat(NL_POLICY.taxes.vat), NL_POLICY);
    expect(pending).toEqual([]);
  });
});
