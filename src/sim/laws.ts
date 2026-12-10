// Wetten: wat ze kosten, hoe groepen erop reageren en wat ze met de economie doen.
// Alle effecten gelden t.o.v. de stand bij de start (economy.reference.laws).

import { LAWS, lawEffects } from '../data/laws';
import type { LawEffects } from '../data/laws';
import {
  LAW_OPINION_COST,
  LAW_OPINION_COST_MAX,
  LAW_OPINION_COST_MIN,
  LAW_OPINION_DRIFT,
  MAX_SATISFACTION_EFFECT_PER_WISH,
} from './balance';
import type { Cause, SatisfactionCause } from './report';
import { LAW_IDS } from './types';
import type { Country, GroupId, LawId } from './types';

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const softCap = (x: number, cap: number) => cap * Math.tanh(x / cap);

/** De richting van behoudend naar progressief: +1 of -1 (in optie-indexen). */
function direction(law: LawId): number {
  const info = LAWS[law];
  return info.progressive >= (info.options.length - 1) / 2 ? 1 : -1;
}

/** De optie-index die een land met deze mate van progressiviteit zou kiezen (kommagetal). */
export function progressivePosition(law: LawId, progressive: number): number {
  const info = LAWS[law];
  const conservative = info.options.length - 1 - info.progressive;
  return conservative + progressive * (info.progressive - conservative);
}

/** Wat een groep in dit land wil (kommagetal tussen de opties). */
export function groupPreference(country: Country, law: LawId, group: GroupId): number {
  const info = LAWS[law];
  const shift = (info.shift[group] ?? 0) * direction(law);
  return clamp(country.opinion[law] + shift, 0, info.options.length - 1);
}

/** Tevredenheid per wet die anders is dan bij de start. */
export function lawSatisfactionCauses(country: Country, group: GroupId): SatisfactionCause[] {
  const causes: SatisfactionCause[] = [];
  for (const law of LAW_IDS) {
    const now = country.laws[law];
    const start = country.economy.reference.laws[law];
    if (now === start) continue;
    const pref = groupPreference(country, law, group);
    const closer = Math.abs(start - pref) - Math.abs(now - pref);
    const value = softCap(LAWS[law].salience * closer, MAX_SATISFACTION_EFFECT_PER_WISH);
    causes.push({ factor: { kind: 'law', law }, deviation: now - start, value });
  }
  return causes;
}

/** Verschil in één soort effect tussen de huidige stand en de start. */
function effectChange(country: Country, law: LawId, key: keyof LawEffects): number {
  const now = lawEffects(law, country.laws[law])[key] ?? 0;
  const start = lawEffects(law, country.economy.reference.laws[law])[key] ?? 0;
  return now - start;
}

/** Groei-oorzaken door wetten. */
export function lawGrowthCauses(country: Country): Cause[] {
  const causes: Cause[] = [];
  for (const law of LAW_IDS) {
    const value = effectChange(country, law, 'growth');
    if (value !== 0) causes.push({ kind: 'law', law, value });
  }
  return causes;
}

/** Extra kosten (of besparing) van wetten, als fractie van het bbp per jaar. */
export function lawBudgetShare(country: Country): number {
  return LAW_IDS.reduce((sum, law) => sum + effectChange(country, law, 'budget'), 0);
}

/** Factor op de kans op stakingen: beperkingen van pers en protest drukken die. */
export function lawStrikeFactor(country: Country): number {
  return LAW_IDS.reduce((f, law) => f * (lawEffects(law, country.laws[law]).strike ?? 1), 1);
}

/** Hoe andere landen reageren op een wetswijziging (relatiepunten, vóór weging). */
export function lawRelationsChange(law: LawId, from: number, to: number): number {
  return (lawEffects(law, to).relations ?? 0) - (lawEffects(law, from).relations ?? 0);
}

/** Verschuiving van de natuurlijke werkloosheid door een wetswijziging. */
export function lawUnemploymentChange(law: LawId, from: number, to: number): number {
  return (lawEffects(law, to).unemployment ?? 0) - (lawEffects(law, from).unemployment ?? 0);
}

/**
 * Factor op de kosten door de publieke opinie: een wet die verder van de opinie
 * af komt te liggen kost meer, een wet die er dichterbij komt minder.
 */
export function lawOpinionFactor(country: Country, law: LawId, to: number): number {
  const opinion = country.opinion[law];
  const from = country.laws[law];
  const away = Math.abs(to - opinion) - Math.abs(from - opinion);
  return clamp(1 + LAW_OPINION_COST * away, LAW_OPINION_COST_MIN, LAW_OPINION_COST_MAX);
}

/** De publieke opinie went langzaam aan de wetten zoals ze zijn. */
export function updateOpinion(country: Country) {
  for (const law of LAW_IDS) {
    country.opinion[law] += LAW_OPINION_DRIFT * (country.laws[law] - country.opinion[law]);
  }
}
