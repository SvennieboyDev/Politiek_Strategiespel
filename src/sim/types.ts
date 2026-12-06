// De volledige spelstate. Alles hier is gewone, serialiseerbare data (JSON):
// geen classes, geen functies, geen Date-objecten.

/** De vijf bevolkingsgroepen, ingedeeld op hun belangrijkste inkomstenbron. */
export type GroupId =
  | 'poor' // armen: uitkering
  | 'middle' // middenklasse: loon
  | 'entrepreneurs' // ondernemers: winst
  | 'elderly' // ouderen: pensioen
  | 'students'; // studenten: studiefinanciering

/** Vaste volgorde van de groepen, zodat er altijd deterministisch wordt geïtereerd. */
export const GROUP_IDS: readonly GroupId[] = [
  'poor',
  'middle',
  'entrepreneurs',
  'elderly',
  'students',
];

export interface PopulationGroup {
  /** Aantal personen in deze groep. */
  size: number;
  /** Tevredenheid van 0 (woedend) tot 100 (dolblij). */
  satisfaction: number;
}

export type Groups = Record<GroupId, PopulationGroup>;

export interface RegionEconomy {
  /** Bruto binnenlands product in euro per jaar. */
  gdp: number;
  /** Werkloosheid als fractie van de beroepsbevolking (0,036 = 3,6%). */
  unemploymentRate: number;
}

/** Een regio: in Nederland een provincie. */
export interface Region {
  id: string;
  name: string;
  /**
   * Minderjarigen. Zij hebben geen eigen inkomen, vallen daarom buiten de vijf
   * groepen en hebben geen eigen tevredenheid. Ze tellen wel mee in de bevolking.
   */
  children: number;
  groups: Groups;
  economy: RegionEconomy;
}

/** Cijfers die alleen op landniveau bestaan. */
export interface NationalEconomy {
  /** Inflatie als fractie per jaar (0,038 = 3,8%). */
  inflation: number;
  /** Staatsschuld in euro. */
  debt: number;
}

export interface Country {
  id: string;
  name: string;
  /** Regio's in vaste volgorde. Landcijfers zijn optellingen hiervan. */
  regions: Region[];
  economy: NationalEconomy;
}

export interface WorldState {
  /** Speldag, begint bij 1. */
  day: number;
  /** Interne toestand van de seeded random generator (zie random.ts). */
  rngState: number;
  countries: Country[];
}
