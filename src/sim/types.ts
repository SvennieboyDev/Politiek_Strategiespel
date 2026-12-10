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
  /**
   * De werkloosheid waar deze regio vanzelf naartoe beweegt als de economie
   * precies op de trend groeit. Bij de start gelijk aan de werkloosheid.
   */
  naturalUnemploymentRate: number;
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
  /** Gemiddelde rente op de staatsschuld per jaar (0,015 = 1,5%). */
  interestRate: number;
  /**
   * Grondslag per belasting als fractie van het bbp. Opbrengst per jaar =
   * tarief × grondslag × bbp. Zo groeit de opbrengst mee met de economie.
   */
  taxBaseShares: Record<TaxId, number>;
  /** Vaste inkomsten buiten de schuifregelaars, in euro per jaar. */
  otherRevenue: number;
  /** Vaste uitgaven buiten de schuifregelaars, in euro per jaar. */
  otherSpending: number;
  /** Groei van het bbp in de laatst doorgerekende maand, per jaar (0,015 = 1,5%). */
  growthRate: number;
  /**
   * Het beleid waarbij de economie gewoon de trend volgt (het beleid bij de start).
   * Afwijkingen hiervan maken de groei hoger of lager.
   */
  reference: {
    taxes: Record<TaxId, number>;
    /** Uitgaven als fractie van het bbp. */
    spendingShares: Record<SpendingId, number>;
  };
}

/** De belastingen die de speler met een schuifregelaar instelt. */
export type TaxId =
  | 'income' // inkomstenbelasting (incl. premies volksverzekeringen), fractie van inkomen
  | 'socialPremiums' // sociale premies werkgevers (WW, WIA, Zvw), fractie van de loonsom
  | 'corporate' // winstbelasting (vennootschapsbelasting), fractie van de winst
  | 'vat' // btw, fractie van de consumptie
  | 'wealth' // vermogensbelasting, effectieve fractie van het vermogen per jaar
  | 'excise' // accijnzen (brandstof, tabak, alcohol), niveau t.o.v. de start (1 = 100%)
  | 'inheritance'; // erfbelasting, fractie van de erfenis

export const TAX_IDS: readonly TaxId[] = [
  'income',
  'socialPremiums',
  'corporate',
  'vat',
  'wealth',
  'excise',
  'inheritance',
];

/** De uitgavenposten die de speler met een schuifregelaar instelt (euro per jaar). */
export type SpendingId =
  | 'benefits' // uitkeringen (bijstand, WW, arbeidsongeschiktheid, toeslagen)
  | 'statePension' // AOW
  | 'studentFinance' // studiefinanciering
  | 'healthcare' // zorg
  | 'education' // onderwijs
  | 'infrastructure' // infrastructuur
  | 'police' // politie
  | 'civilServiceWages'; // salarissen van rijksambtenaren

export const SPENDING_IDS: readonly SpendingId[] = [
  'benefits',
  'statePension',
  'studentFinance',
  'healthcare',
  'education',
  'infrastructure',
  'police',
  'civilServiceWages',
];

export interface Policy {
  taxes: Record<TaxId, number>;
  /** Uitgaven in euro per jaar. */
  spending: Record<SpendingId, number>;
}

export interface Country {
  id: string;
  name: string;
  /** Regio's in vaste volgorde. Landcijfers zijn optellingen hiervan. */
  regions: Region[];
  economy: NationalEconomy;
  policy: Policy;
}

export interface WorldState {
  /** Speldag, begint bij 1. */
  day: number;
  /** Interne toestand van de seeded random generator (zie random.ts). */
  rngState: number;
  countries: Country[];
}
