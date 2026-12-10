// Waar de wetten van een land bij de start staan (begin 2024, vereenvoudigd).
// De eerste negen wetten staan per land in profiles.ts; de rest volgt uit de
// uitzonderingen hieronder of uit hoe progressief het land is.

import { LAW_IDS } from '../../sim/types';
import type { LawId } from '../../sim/types';

const FIRST: LawId[] = [
  'samesexMarriage',
  'abortion',
  'euthanasia',
  'softDrugs',
  'deathPenalty',
  'conscription',
  'nuclear',
  'retirementAge',
  'minimumWage',
];

/** Schengenlanden begin 2024: open binnengrenzen. */
const SCHENGEN = new Set(
  'AUT BEL CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LTU LUX MLT NLD NOR POL PRT SVK SVN ESP SWE CHE HRV'.split(' '),
);

/** Afwijkingen van de standaard, per land. */
const OVERRIDES: Record<string, Partial<Record<LawId, number>>> = {
  RUS: { pressFreedom: 2, protest: 2, immigration: 0 },
  BLR: { pressFreedom: 2, protest: 2, immigration: 0 },
  TUR: { pressFreedom: 1, protest: 1 },
  HUN: { pressFreedom: 1, immigration: 0 },
  SRB: { pressFreedom: 1 },
  POL: { immigration: 0, sundayShopping: 0 },
  DNK: { immigration: 0 },
  FRA: { workWeek: 1, prostitution: 0 },
  SWE: { prostitution: 0 },
  NOR: { prostitution: 0 },
  ISL: { prostitution: 0 },
  IRL: { prostitution: 0 },
  DEU: { sundayShopping: 0, tuition: 0 },
  AUT: { sundayShopping: 0, tuition: 0 },
  CHE: { sundayShopping: 0 },
  GBR: { tuition: 2 },
};

/** Landen zonder (noemenswaardig) collegegeld. */
const FREE_TUITION = new Set('NOR SWE FIN DNK CZE POL SVK SVN EST GRC HRV ISL MLT CYP'.split(' '));

export function startLaws(id: string, firstNine: string, progressive: number): Record<LawId, number> {
  const laws = {} as Record<LawId, number>;
  for (const law of LAW_IDS) laws[law] = 1;
  FIRST.forEach((law, i) => (laws[law] = Number(firstNine[i] ?? 0)));
  laws.workWeek = 0;
  laws.pressFreedom = 0;
  laws.protest = 0;
  laws.borders = SCHENGEN.has(id) ? 0 : 1;
  laws.climate = progressive >= 0.65 ? 2 : progressive < 0.35 ? 0 : 1;
  if (FREE_TUITION.has(id)) laws.tuition = 0;
  return { ...laws, ...OVERRIDES[id] };
}
