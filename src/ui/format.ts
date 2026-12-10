// Getallen in Nederlandse notatie voor de speler.

const integer = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('nl-NL', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const upToOneDecimal = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

/** 1234567 → "1.234.567" */
export function formatInteger(value: number): string {
  return integer.format(value);
}

/** 0,035 → "3,5%" */
export function formatPercent(fraction: number): string {
  return `${oneDecimal.format(fraction * 100)}%`;
}

/** 1.200.000.000 → "€ 1,2 mld"; kleinere bedragen in mln of hele euro's. */
export function formatEuro(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e9) return `€ ${upToOneDecimal.format(value / 1e9)} mld`;
  if (abs >= 1e6) return `€ ${upToOneDecimal.format(value / 1e6)} mln`;
  return `€ ${integer.format(value)}`;
}

/** Bedrag met teken: "+€ 1,2 mld" of "-€ 300 mln". */
export function formatEuroChange(value: number): string {
  if (value === 0) return formatEuro(0);
  return `${value > 0 ? '+' : '-'}${formatEuro(Math.abs(value))}`;
}

/** Fractie met teken en vast aantal decimalen: 0,0004 → "+0,04%". */
export function formatSignedPercent(fraction: number, decimals = 2): string {
  const text = new Intl.NumberFormat('nl-NL', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    signDisplay: 'exceptZero',
  }).format(fraction * 100);
  return `${text}%`;
}

/** Punten met teken en één decimaal: 3,24 → "+3,2". */
export function formatSignedPoints(value: number): string {
  return new Intl.NumberFormat('nl-NL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(value);
}
