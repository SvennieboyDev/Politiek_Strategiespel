// Grote projecten. Ze kosten eenmalig politiek vermogen (dat je in een pot spaart)
// en daarna geld tijdens de bouw. Bij oplevering groeit de economie van de
// betrokken provincies harder.
//
// Bedragen en bouwtijden zijn afgeronde schattingen op basis van de plannen en
// ramingen van het Rijk (MIRT); de effecten op de groei zijn spelwaarden.

/** Wat er op de kaart verschijnt: een spoorlijn, weg, dijk of bouwterrein. */
export type ProjectKind = 'rail' | 'road' | 'dike' | 'site';

export interface ProjectInfo {
  id: string;
  countryId: string;
  name: string;
  kind: ProjectKind;
  /** Het tracé als lijnen van [lengtegraad, breedtegraad]; bij een bouwterrein één punt. */
  route: Array<Array<[number, number]>>;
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
    countryId: 'NLD',
    kind: 'rail',
    route: [[[5.47, 52.51], [5.75, 52.71], [5.92, 52.96], [6.1, 53.11], [6.56, 53.21]]],
    name: 'Lelylijn',
    regionIds: ['flevoland', 'fryslan', 'groningen'],
    capitalCost: 400,
    moneyCost: 7 * MLD,
    months: 72,
    growthBonus: 0.004,
  },
  {
    id: 'nedersaksenlijn',
    countryId: 'NLD',
    kind: 'rail',
    route: [[[6.56, 53.21], [6.88, 53.1], [6.95, 52.99], [6.9, 52.78], [6.74, 52.66], [6.62, 52.58]]],
    name: 'Nedersaksenlijn',
    regionIds: ['groningen', 'drenthe', 'overijssel'],
    capitalCost: 200,
    moneyCost: 1.5 * MLD,
    months: 48,
    growthBonus: 0.002,
  },
  {
    id: 'maasvlakte',
    countryId: 'NLD',
    kind: 'site',
    route: [[[4.03, 51.96]]],
    name: 'Uitbreiding haven Rotterdam',
    regionIds: ['zuid-holland'],
    capitalCost: 250,
    moneyCost: 3 * MLD,
    months: 48,
    growthBonus: 0.003,
  },
  {
    id: 'noord-zuidlijn',
    countryId: 'NLD',
    kind: 'rail',
    route: [[[4.9, 52.38], [4.89, 52.35], [4.873, 52.339], [4.82, 52.33], [4.76, 52.31]]],
    name: 'Noord/Zuidlijn naar Schiphol',
    regionIds: ['noord-holland'],
    capitalCost: 250,
    moneyCost: 3.5 * MLD,
    months: 60,
    growthBonus: 0.002,
  },
  {
    id: 'ring-utrecht',
    countryId: 'NLD',
    kind: 'road',
    route: [[[5.17, 52.13], [5.19, 52.1], [5.18, 52.07], [5.15, 52.04], [5.1, 52.05]]],
    name: 'Verbreding Ring Utrecht',
    regionIds: ['utrecht'],
    capitalCost: 150,
    moneyCost: 1.5 * MLD,
    months: 36,
    growthBonus: 0.002,
  },
  {
    id: 'brainport',
    countryId: 'NLD',
    kind: 'site',
    route: [[[5.47, 51.44]]],
    name: 'Brainport Eindhoven',
    regionIds: ['noord-brabant'],
    capitalCost: 200,
    moneyCost: 2 * MLD,
    months: 36,
    growthBonus: 0.003,
  },
  {
    id: 'a15',
    countryId: 'NLD',
    kind: 'road',
    route: [[[5.86, 51.9], [5.95, 51.92], [6.07, 51.93]]],
    name: 'Doortrekken A15',
    regionIds: ['gelderland'],
    capitalCost: 150,
    moneyCost: 1.4 * MLD,
    months: 48,
    growthBonus: 0.002,
  },
  {
    id: 'deltawerken',
    countryId: 'NLD',
    kind: 'dike',
    route: [[[3.69, 51.66], [3.7, 51.62], [3.72, 51.59]], [[4.06, 51.9], [4.13, 51.89]]],
    name: 'Versterking Deltawerken',
    regionIds: ['zeeland', 'zuid-holland'],
    capitalCost: 150,
    moneyCost: 2 * MLD,
    months: 48,
    growthBonus: 0.001,
  },
  {
    id: 'drielandentrein',
    countryId: 'NLD',
    kind: 'rail',
    route: [[[5.7, 50.85], [5.9, 50.8], [6.09, 50.77]], [[5.7, 50.85], [5.67, 50.73], [5.57, 50.62]]],
    name: 'Drielandentrein Maastricht–Aken–Luik',
    regionIds: ['limburg'],
    capitalCost: 120,
    moneyCost: 0.8 * MLD,
    months: 36,
    growthBonus: 0.002,
  },
  {
    id: 'hsl-oost',
    countryId: 'NLD',
    kind: 'rail',
    route: [[[5.11, 52.09], [5.43, 52.04], [5.9, 51.98], [6.14, 51.87]]],
    name: 'Snelle spoorlijn Utrecht–Arnhem–Duitsland',
    regionIds: ['utrecht', 'gelderland'],
    capitalCost: 300,
    moneyCost: 5 * MLD,
    months: 60,
    growthBonus: 0.003,
  },
  {
    id: 'zuidasdok',
    countryId: 'NLD',
    kind: 'road',
    route: [[[4.84, 52.338], [4.87, 52.336], [4.9, 52.333]]],
    name: 'Zuidasdok',
    regionIds: ['noord-holland'],
    capitalCost: 180,
    moneyCost: 2.5 * MLD,
    months: 48,
    growthBonus: 0.0015,
  },
];

export function findProject(id: string): ProjectInfo | undefined {
  return PROJECTS.find((p) => p.id === id);
}
