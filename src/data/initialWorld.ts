// Bouwt de beginstate van het spel uit de startdata.

import { START_SATISFACTION } from '../sim/balance';
import { seedToState } from '../sim/random';
import { GROUP_IDS } from '../sim/types';
import type { Country, GroupId, Groups, Region, WorldState } from '../sim/types';
import { NL_NATIONAL, NL_PROVINCES } from './netherlands';
import { NL_POLICY } from './netherlandsPolicy';
import type { ProvinceData } from './netherlands';

/**
 * Verdeelt een geheel aantal over groepen volgens fracties, zodat de delen
 * precies optellen tot het totaal (methode van de grootste overschotten).
 */
export function distributeInteger(
  total: number,
  shares: Record<GroupId, number>,
): Record<GroupId, number> {
  const shareSum = GROUP_IDS.reduce((sum, id) => sum + shares[id], 0);
  const exact = GROUP_IDS.map((id) => (total * shares[id]) / shareSum);
  const result = exact.map(Math.floor);
  let remaining = total - result.reduce((a, b) => a + b, 0);

  // Geef de overgebleven personen aan de groepen met het grootste overschot.
  // Bij gelijke overschotten wint de eerste groep, zodat het deterministisch is.
  const order = GROUP_IDS.map((_, i) => i).sort(
    (a, b) => exact[b]! - result[b]! - (exact[a]! - result[a]!) || a - b,
  );
  for (const i of order) {
    if (remaining <= 0) break;
    result[i]! += 1;
    remaining -= 1;
  }

  const out = {} as Record<GroupId, number>;
  GROUP_IDS.forEach((id, i) => {
    out[id] = result[i]!;
  });
  return out;
}

export function createRegion(data: ProvinceData): Region {
  const children = Math.round(data.population * data.childShare);
  const sizes = distributeInteger(data.population - children, data.groupShares);

  const groups = {} as Groups;
  for (const id of GROUP_IDS) {
    groups[id] = { size: sizes[id], satisfaction: START_SATISFACTION[id] };
  }

  return {
    id: data.id,
    name: data.name,
    children,
    groups,
    economy: { gdp: data.gdp, unemploymentRate: data.unemploymentRate },
  };
}

export function createNetherlands(): Country {
  return {
    id: 'nl',
    name: 'Nederland',
    regions: NL_PROVINCES.map(createRegion),
    economy: { inflation: NL_NATIONAL.inflation, debt: NL_NATIONAL.debt },
    policy: structuredClone(NL_POLICY),
  };
}

export function createInitialWorld(seed: number): WorldState {
  return {
    day: 1,
    rngState: seedToState(seed),
    countries: [createNetherlands()],
  };
}
