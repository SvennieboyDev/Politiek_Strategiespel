import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../../data/initialWorld';
import { simulateDay } from '../../sim/simulateDay';
import { headlines } from './headlines';

describe('krantenkoppen', () => {
  it('maken een kop van een belastingbesluit', () => {
    const { report } = simulateDay(createInitialWorld(1), [
      { type: 'setTaxRate', countryId: 'nl', tax: 'vat', value: 0.22 },
    ]);
    const titles = headlines(report, 'nl').map((s) => s.title);
    expect(titles).toContain('Btw omhoog naar 22,0%');
  });

  it('zetten een staking bovenaan', () => {
    const { report } = simulateDay(createInitialWorld(1), []);
    report.events.push({ type: 'incident', countryId: 'nl', incident: 'strike' });
    expect(headlines(report, 'nl')[0]!.title).toBe('Landelijke staking legt land plat');
  });

  it('hebben altijd minstens één bericht', () => {
    const { report } = simulateDay(createInitialWorld(1), []);
    expect(headlines(report, 'nl').length).toBeGreaterThan(0);
  });
});
