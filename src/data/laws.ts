// De wetten in het spel. Elke wet heeft een paar opties op een rij; een land
// staat op één optie en kan per besluit stappen zetten.
//
// - progressive: de optie die een progressieve bevolking wil. Een behoudende
//   bevolking wil de andere kant op.
// - shift: hoe ver een groep afwijkt van de landelijke opinie, in stappen richting
//   de progressieve optie (negatief: de andere kant op).
// - salience: tevredenheidspunten per stap dichter bij (of verder van) wat een
//   groep wil, t.o.v. de stand bij de start.
// - effects: per optie de economische gevolgen (t.o.v. de stand bij de start):
//   growth (extra groei per jaar), unemployment (natuurlijke werkloosheid),
//   budget (kosten in fractie van het bbp per jaar; negatief is een besparing),
//   relations (hoe andere, progressieve landen erop reageren) en strike
//   (factor op de kans op stakingen en onrust).
// De getallen zijn spelwaarden, geen metingen.

import type { GroupId, LawId } from '../sim/types';

export interface LawEffects {
  growth?: number;
  unemployment?: number;
  budget?: number;
  relations?: number;
  strike?: number;
}

export interface LawInfo {
  id: LawId;
  name: string;
  options: string[];
  progressive: number;
  shift: Partial<Record<GroupId, number>>;
  salience: number;
  /** Basiskosten in politiek vermogen per stap. */
  cost: number;
  effects?: LawEffects[];
}

const CULTURAL = { students: 0.6, elderly: -0.6 };

export const LAWS: Record<LawId, LawInfo> = {
  samesexMarriage: {
    id: 'samesexMarriage',
    name: 'Homohuwelijk',
    options: ['Verboden', 'Partnerschap', 'Toegestaan'],
    progressive: 2,
    shift: CULTURAL,
    salience: 2,
    cost: 25,
    effects: [{ relations: -3 }, { relations: -1 }, {}],
  },
  abortion: {
    id: 'abortion',
    name: 'Abortus',
    options: ['Verboden', 'Beperkt', 'Toegestaan'],
    progressive: 2,
    shift: CULTURAL,
    salience: 3,
    cost: 30,
  },
  euthanasia: {
    id: 'euthanasia',
    name: 'Euthanasie',
    options: ['Verboden', 'Strikt', 'Ruim'],
    progressive: 2,
    shift: { students: 0.4, elderly: -0.3 },
    salience: 2,
    cost: 25,
  },
  softDrugs: {
    id: 'softDrugs',
    name: 'Softdrugs',
    options: ['Verboden', 'Gedoogd', 'Legaal'],
    progressive: 2,
    shift: { students: 1, elderly: -1 },
    salience: 2,
    cost: 20,
    effects: [{}, {}, { budget: -0.0005 }],
  },
  deathPenalty: {
    id: 'deathPenalty',
    name: 'Doodstraf',
    options: ['Afgeschaft', 'Toegestaan'],
    progressive: 0,
    shift: CULTURAL,
    salience: 3,
    cost: 40,
    effects: [{}, { relations: -25 }],
  },
  conscription: {
    id: 'conscription',
    name: 'Dienstplicht',
    options: ['Geen', 'Opkomstplicht', 'Dienstplicht'],
    progressive: 0,
    shift: { students: 1.5, middle: 0.3, elderly: -0.8 },
    salience: 2,
    cost: 30,
    effects: [
      {},
      { budget: 0.0005 },
      { budget: 0.002, growth: -0.002, unemployment: -0.004 },
    ],
  },
  nuclear: {
    id: 'nuclear',
    name: 'Kernenergie',
    options: ['Verboden', 'Bestaande centrales', 'Uitbreiden'],
    progressive: 0,
    shift: { students: 0.5, entrepreneurs: -0.8 },
    salience: 1.5,
    cost: 25,
    effects: [{ growth: -0.001 }, {}, { growth: 0.001, budget: 0.001 }],
  },
  retirementAge: {
    id: 'retirementAge',
    name: 'Pensioenleeftijd',
    options: ['65 jaar', '67 jaar', '70 jaar'],
    progressive: 0,
    shift: { elderly: 1.5, middle: 0.5, entrepreneurs: -0.8, students: -0.3 },
    salience: 4,
    cost: 35,
    effects: [
      { budget: 0.006, growth: -0.001 },
      {},
      { budget: -0.006, growth: 0.001 },
    ],
  },
  minimumWage: {
    id: 'minimumWage',
    name: 'Minimumloon',
    options: ['Geen', 'Laag', 'Hoog'],
    progressive: 2,
    shift: { poor: 1, middle: 0.3, entrepreneurs: -1.2 },
    salience: 4,
    cost: 25,
    effects: [{ unemployment: -0.005 }, {}, { unemployment: 0.005, growth: -0.001 }],
  },
  workWeek: {
    id: 'workWeek',
    name: 'Werkweek',
    options: ['40 uur', '36 uur', '32 uur'],
    progressive: 2,
    shift: { middle: 0.6, entrepreneurs: -1.2, students: 0.3 },
    salience: 3,
    cost: 30,
    effects: [{}, { growth: -0.002 }, { growth: -0.004, unemployment: -0.003 }],
  },
  immigration: {
    id: 'immigration',
    name: 'Immigratie',
    options: ['Streng', 'Gemiddeld', 'Ruim'],
    progressive: 2,
    shift: { students: 0.6, entrepreneurs: 0.4, elderly: -0.6, poor: -0.4 },
    salience: 3,
    cost: 25,
    effects: [{ growth: -0.001 }, {}, { growth: 0.001, budget: 0.0005 }],
  },
  borders: {
    id: 'borders',
    name: 'Grenzen',
    options: ['Open', 'Controles', 'Gesloten'],
    progressive: 0,
    shift: { students: 0.8, entrepreneurs: 0.6, elderly: -0.6 },
    salience: 2,
    cost: 25,
    effects: [
      {},
      { budget: 0.0005, growth: -0.0005 },
      { budget: 0.003, growth: -0.004, relations: -15 },
    ],
  },
  pressFreedom: {
    id: 'pressFreedom',
    name: 'Persvrijheid',
    options: ['Vrij', 'Beperkt', 'Censuur'],
    progressive: 0,
    shift: { students: 1, middle: 0.3, elderly: -0.2 },
    salience: 4,
    cost: 40,
    effects: [{}, { relations: -10, strike: 0.8 }, { relations: -30, strike: 0.6, growth: -0.002 }],
  },
  protest: {
    id: 'protest',
    name: 'Demonstratierecht',
    options: ['Vrij', 'Beperkt', 'Verboden'],
    progressive: 0,
    shift: { students: 1, middle: 0.4, poor: 0.4, elderly: -0.4 },
    salience: 4,
    cost: 40,
    effects: [{}, { strike: 0.6, relations: -5 }, { strike: 0.2, relations: -25 }],
  },
  rentControl: {
    id: 'rentControl',
    name: 'Huurregulering',
    options: ['Vrij', 'Gereguleerd', 'Streng'],
    progressive: 2,
    shift: { poor: 1, students: 1, entrepreneurs: -1.2 },
    salience: 3,
    cost: 20,
    effects: [{ growth: 0.0005 }, {}, { growth: -0.001 }],
  },
  climate: {
    id: 'climate',
    name: 'Klimaatbeleid',
    options: ['Minimaal', 'Gemiddeld', 'Ambitieus'],
    progressive: 2,
    shift: { students: 1, entrepreneurs: -0.8, elderly: -0.3, poor: -0.3 },
    salience: 2,
    cost: 25,
    effects: [{ growth: 0.001, relations: -5 }, {}, { growth: -0.0015, budget: 0.002 }],
  },
  tuition: {
    id: 'tuition',
    name: 'Collegegeld',
    options: ['Gratis', 'Laag', 'Hoog'],
    progressive: 0,
    shift: { students: 2, entrepreneurs: -0.3 },
    salience: 3,
    cost: 20,
    effects: [{ budget: 0.0007 }, {}, { budget: -0.0007 }],
  },
  guns: {
    id: 'guns',
    name: 'Vuurwapens',
    options: ['Verboden', 'Vergunning', 'Vrij'],
    progressive: 0,
    shift: { elderly: -0.3, students: 0.3 },
    salience: 1.5,
    cost: 20,
  },
  prostitution: {
    id: 'prostitution',
    name: 'Prostitutie',
    options: ['Verboden', 'Gereguleerd', 'Legaal'],
    progressive: 2,
    shift: CULTURAL,
    salience: 1,
    cost: 15,
  },
  sundayShopping: {
    id: 'sundayShopping',
    name: 'Koopzondag',
    options: ['Verboden', 'Beperkt', 'Vrij'],
    progressive: 2,
    shift: { entrepreneurs: 0.8, elderly: -0.6, students: 0.4 },
    salience: 1,
    cost: 10,
    effects: [{ growth: -0.0005 }, {}, { growth: 0.0005 }],
  },
};

/** Effecten van één optie (lege effecten als de wet er geen heeft). */
export function lawEffects(law: LawId, option: number): LawEffects {
  return LAWS[law].effects?.[option] ?? {};
}
