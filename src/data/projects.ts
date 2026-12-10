// Grote projecten. Ze kosten eenmalig politiek vermogen (dat je in een pot spaart)
// en daarna geld tijdens de bouw. Bij oplevering groeit de economie van de
// betrokken provincies harder.
//
// Bedragen en bouwtijden zijn afgeronde schattingen op basis van de plannen en
// ramingen van het Rijk (MIRT); de effecten op de groei zijn spelwaarden.

export interface ProjectInfo {
  id: string;
  name: string;
  regionIds: string[];
  /** Politiek vermogen dat in de pot moet voordat de bouw begint. */
  capitalCost: number;
  /** Totale kosten in euro, verdeeld over de bouwtijd. */
  moneyCost: number;
  /** Bouwtijd in speldagen (maanden) bij normale bureaucratie. */
  months: number;
  /** Extra groei per jaar in de betrokken provincies na oplevering. */
  growthBonus: number;
}

const MLD = 1_000_000_000;

export const PROJECTS: readonly ProjectInfo[] = [
  {
    id: 'lelylijn',
    name: 'Lelylijn',
    regionIds: ['flevoland', 'fryslan', 'groningen'],
    capitalCost: 400,
    moneyCost: 7 * MLD,
    months: 72,
    growthBonus: 0.004,
  },
  {
    id: 'nedersaksenlijn',
    name: 'Nedersaksenlijn',
    regionIds: ['groningen', 'drenthe', 'overijssel'],
    capitalCost: 200,
    moneyCost: 1.5 * MLD,
    months: 48,
    growthBonus: 0.002,
  },
  {
    id: 'maasvlakte',
    name: 'Uitbreiding haven Rotterdam',
    regionIds: ['zuid-holland'],
    capitalCost: 250,
    moneyCost: 3 * MLD,
    months: 48,
    growthBonus: 0.003,
  },
  {
    id: 'noord-zuidlijn',
    name: 'Noord/Zuidlijn naar Schiphol',
    regionIds: ['noord-holland'],
    capitalCost: 250,
    moneyCost: 3.5 * MLD,
    months: 60,
    growthBonus: 0.002,
  },
  {
    id: 'ring-utrecht',
    name: 'Verbreding Ring Utrecht',
    regionIds: ['utrecht'],
    capitalCost: 150,
    moneyCost: 1.5 * MLD,
    months: 36,
    growthBonus: 0.002,
  },
  {
    id: 'brainport',
    name: 'Brainport Eindhoven',
    regionIds: ['noord-brabant'],
    capitalCost: 200,
    moneyCost: 2 * MLD,
    months: 36,
    growthBonus: 0.003,
  },
  {
    id: 'a15',
    name: 'Doortrekken A15',
    regionIds: ['gelderland'],
    capitalCost: 150,
    moneyCost: 1.4 * MLD,
    months: 48,
    growthBonus: 0.002,
  },
  {
    id: 'deltawerken',
    name: 'Versterking Deltawerken',
    regionIds: ['zeeland', 'zuid-holland'],
    capitalCost: 150,
    moneyCost: 2 * MLD,
    months: 48,
    growthBonus: 0.001,
  },
  {
    id: 'drielandentrein',
    name: 'Drielandentrein Maastricht–Aken–Luik',
    regionIds: ['limburg'],
    capitalCost: 120,
    moneyCost: 0.8 * MLD,
    months: 36,
    growthBonus: 0.002,
  },
];

export function findProject(id: string): ProjectInfo | undefined {
  return PROJECTS.find((p) => p.id === id);
}
