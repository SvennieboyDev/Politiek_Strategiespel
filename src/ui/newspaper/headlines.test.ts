import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../../data/initialWorld';
import { simulateDay } from '../../sim/simulateDay';
import { headlines } from './headlines';

describe('krantenkoppen', () => {
  it('maken een kop van een belastingbesluit', () => {
    const { report } = simulateDay(createInitialWorld(1), [
      { type: 'setTaxRate', countryId: 'NLD', tax: 'vat', value: 0.22 },
    ]);
    const titles = headlines(report, 'NLD').map((s) => s.title);
    expect(titles).toContain('Btw omhoog naar 22,0%');
  });

  it('zetten een staking bovenaan', () => {
    const { report } = simulateDay(createInitialWorld(1), []);
    report.events.push({ type: 'incident', countryId: 'NLD', incident: 'strike' });
    expect(headlines(report, 'NLD')[0]!.title).toBe('Landelijke staking legt land plat');
  });

  it('hebben altijd minstens één bericht', () => {
    const { report } = simulateDay(createInitialWorld(1), []);
    expect(headlines(report, 'NLD').length).toBeGreaterThan(0);
  });

  it('melden buitenlands nieuws: sancties tegen ons en migratie', () => {
    const world = createInitialWorld(1, ['NLD', 'DEU', 'POL']);
    const { report } = simulateDay(world, []);
    report.events.push(
      { type: 'sanctionsChanged', countryId: 'DEU', target: 'NLD', active: true },
      { type: 'migration', from: 'POL', to: 'NLD', people: 3000 },
    );
    const titles = headlines(report, 'NLD', world).map((s) => s.title);
    expect(titles).toContain('Duitsland stelt sancties tegen ons in');
    expect(titles.some((t) => t.endsWith('nieuwkomers deze maand'))).toBe(true);
  });

  it('melden een wetswijziging in een buurland', () => {
    const world = createInitialWorld(1, ['NLD', 'DEU']);
    const { report } = simulateDay(world, []);
    report.events.push({ type: 'lawChanged', countryId: 'DEU', law: 'nuclear', from: 0, to: 1 });
    const titles = headlines(report, 'NLD', world).map((s) => s.title);
    expect(titles).toContain('Duitsland: kernenergie nu bestaande centrales');
  });
});
