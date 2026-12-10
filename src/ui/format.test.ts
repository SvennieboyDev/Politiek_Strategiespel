import { describe, expect, it } from 'vitest';
import {
  formatEuro,
  formatEuroChange,
  formatInteger,
  formatPercent,
  formatSignedPercent,
  formatSignedPoints,
} from './format';

describe('Nederlandse notatie', () => {
  it('formatteert getallen', () => {
    expect(formatInteger(1234567)).toBe('1.234.567');
    expect(formatPercent(0.035)).toBe('3,5%');
    expect(formatEuro(1.2e9)).toBe('€ 1,2 mld');
    expect(formatEuro(3.4e6)).toBe('€ 3,4 mln');
    expect(formatEuro(245e9)).toBe('€ 245 mld');
    expect(formatEuro(1040e9)).toBe('€ 1.040 mld');
    expect(formatEuroChange(1.2e9)).toBe('+€ 1,2 mld');
    expect(formatEuroChange(-0.3e9)).toBe('-€ 300 mln');
    expect(formatSignedPercent(0.0004)).toBe('+0,04%');
    expect(formatSignedPercent(-0.015, 1)).toBe('-1,5%');
    expect(formatSignedPercent(0)).toBe('0,00%');
    expect(formatSignedPoints(3.24)).toBe('+3,2');
    expect(formatSignedPoints(-0.06)).toBe('-0,1');
  });
});
