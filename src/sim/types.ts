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
  /** Extra groei per jaar door opgeleverde projecten in deze regio. */
  growthBonus: number;
}

/** Een stad. Steden groeien langzaam, vooral in regio's die het goed doen. */
export interface City {
  id: string;
  name: string;
  population: number;
  lon: number;
  lat: number;
  capital: boolean;
}

/** Een regio: in Nederland een provincie, in Duitsland een Bundesland, enzovoort. */
export interface Region {
  id: string;
  name: string;
  cities: City[];
  /**
   * Aandeel armen en ondernemers onder de volwassenen bij de start. De groepen
   * verschuiven door het beleid; dit is het ijkpunt daarvoor.
   */
  baseShares: { poor: number; entrepreneurs: number };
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
    /** De wetten bij de start. Effecten van wetten gelden t.o.v. deze stand. */
    laws: Record<LawId, number>;
    /** Groei-effect van sancties bij de start (zit al in de trend). */
    sanctionEffect: number;
    /** Schuld (fractie van het bbp) en rente bij de start. */
    debtRatio: number;
    interestRate: number;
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

/** Waar een wens van een groep over gaat. */
export type WishFactor =
  | { kind: 'tax'; tax: TaxId } // afwijking in procentpunten van het startbeleid
  | { kind: 'spending'; category: SpendingId } // afwijking in % t.o.v. het startbeleid (als deel van het bbp)
  | { kind: 'inflation' } // procentpunten boven het inflatiedoel
  | { kind: 'unemployment' } // procentpunten boven de normale werkloosheid van de provincie
  | { kind: 'growth' } // procentpunten groei boven de trend
  | { kind: 'law'; law: LawId }; // stappen dichter bij (of verder van) wat de groep wil

/** De wetten die een land kan veranderen (zie src/data/laws.ts). */
export type LawId =
  | 'samesexMarriage'
  | 'abortion'
  | 'euthanasia'
  | 'softDrugs'
  | 'deathPenalty'
  | 'conscription'
  | 'nuclear'
  | 'retirementAge'
  | 'minimumWage'
  | 'workWeek'
  | 'immigration'
  | 'borders'
  | 'pressFreedom'
  | 'protest'
  | 'rentControl'
  | 'climate'
  | 'tuition'
  | 'guns'
  | 'prostitution'
  | 'sundayShopping';

export const LAW_IDS: readonly LawId[] = [
  'samesexMarriage',
  'abortion',
  'euthanasia',
  'softDrugs',
  'deathPenalty',
  'conscription',
  'nuclear',
  'retirementAge',
  'minimumWage',
  'workWeek',
  'immigration',
  'borders',
  'pressFreedom',
  'protest',
  'rentControl',
  'climate',
  'tuition',
  'guns',
  'prostitution',
  'sundayShopping',
];

export interface Wish {
  factor: WishFactor;
  /**
   * Tevredenheidspunten per eenheid afwijking (zie WishFactor). Positief: de groep
   * wil er meer van. Negatief: de groep wil er minder van.
   */
  weight: number;
}

/**
 * Wat een groep wil. Dit staat in de state, zodat wensen tijdens het spel kunnen
 * veranderen en er nieuwe wensen bij kunnen komen.
 */
export interface GroupWishes {
  /** Tevredenheid als alles normaal is (schaal 0-100). */
  base: number;
  wishes: Wish[];
}

export interface Politics {
  /** Populariteit van 0 tot 100: de gemiddelde tevredenheid van alle volwassenen. */
  popularity: number;
  /** Bureaucratie van 0 (chaos) tot 100 (verstard). Rond 50 is gezond. */
  bureaucracy: number;
  /** Politiek vermogen dat vandaag nog te besteden is. Vervalt aan het eind van de dag. */
  capital: number;
}

export type ProjectStatus = 'saving' | 'building' | 'done';

/** Een project waar het land aan begonnen is (sparen, bouwen of klaar). */
export interface ProjectState {
  id: string;
  status: ProjectStatus;
  /** Politiek vermogen dat al in de projectpot zit. */
  saved: number;
  /** Bouwvoortgang van 0 tot 1. */
  progress: number;
}

export interface Country {
  /** ISO 3166-1 alpha-3, bijvoorbeeld NLD. */
  id: string;
  name: string;
  /** De leider (bij een bot een verzonnen naam). */
  leader: string;
  /** Ligging van de hoofdstad [lengtegraad, breedtegraad]. */
  position: [number, number];
  /** Hoe progressief de bevolking is, van 0 (behoudend) tot 1 (progressief). */
  progressive: number;
  eu: boolean;
  nato: boolean;
  /** Regio's in vaste volgorde. Landcijfers zijn optellingen hiervan. */
  regions: Region[];
  economy: NationalEconomy;
  policy: Policy;
  wishes: Record<GroupId, GroupWishes>;
  politics: Politics;
  projects: ProjectState[];
  /** Per wet de gekozen optie (index in src/data/laws.ts). */
  laws: Record<LawId, number>;
  /** Waar de publieke opinie per wet ligt (kommagetal tussen de opties). */
  opinion: Record<LawId, number>;
  /** Hoe dit land over andere landen denkt, van -100 tot 100. */
  relations: Record<string, number>;
  /** Landen waartegen dit land sancties heeft ingesteld. */
  sanctions: string[];
}

export interface WorldState {
  /** Speldag, begint bij 1. */
  day: number;
  /** Interne toestand van de seeded random generator (zie random.ts). */
  rngState: number;
  /** Het land van de speler. De andere landen worden door bots bestuurd. */
  playerCountryId: string;
  countries: Country[];
}
