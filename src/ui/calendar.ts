// Speldag naar maand en jaar: 1 speldag = 1 maand, dag 1 = januari 2024.

const MONTHS = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
];

export const START_YEAR = 2024;

export function formatMonth(day: number): string {
  const index = day - 1;
  return `${MONTHS[index % 12]} ${START_YEAR + Math.floor(index / 12)}`;
}
