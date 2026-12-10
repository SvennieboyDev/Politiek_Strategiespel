// Bots: de leiders van de andere landen. Ze maken gewone Actions, net als een
// speler, en betalen ze met hetzelfde politiek vermogen. Puur en deterministisch:
// dezelfde wereld geeft dezelfde besluiten.

import { LAWS } from '../data/laws';
import type { Action } from './actions';
import { planActions } from './applyAction';
import { countryGdp, countryGroupSatisfaction } from './aggregate';
import { BUREAUCRACY_HIGH, BUREAUCRACY_LOW, TAX_LIMITS } from './balance';
import { computeBudget } from './budget';
import { distanceKm } from './diplomacy';
import { GROUP_IDS, LAW_IDS } from './types';
import type { Country, WorldState } from './types';

/** Eenvoudige hash-generator: geeft voor (wereld, land) een vaste reeks getallen. */
function randomFor(world: WorldState, countryId: string): () => number {
  let h = (world.rngState ^ (world.day * 2654435761)) >>> 0;
  for (const ch of countryId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function taxStep(c: Country, tax: 'income' | 'vat' | 'corporate', delta: number): Action | null {
  const value = Math.round((c.policy.taxes[tax] + delta) * 1000) / 1000;
  const { min, max } = TAX_LIMITS[tax];
  if (value < min || value > max) return null;
  return { type: 'setTaxRate', countryId: c.id, tax, value };
}

function spendStep(c: Country, category: keyof Country['policy']['spending'], factor: number): Action {
  return { type: 'setSpending', countryId: c.id, category, value: Math.round(c.policy.spending[category] * factor) };
}

/** Wat een bot vandaag zou willen doen, in volgorde van belang. */
function wishes(world: WorldState, c: Country, random: () => number): Action[] {
  const out: Action[] = [];
  const gdp = countryGdp(c);
  const balance = computeBudget(c).balance / gdp;

  // 1. De begroting: grote tekorten dichten, overschotten teruggeven.
  if (balance < -0.03 && random() < 0.3) {
    const pick = random();
    const step =
      pick < 0.4 ? taxStep(c, 'vat', 0.005) : pick < 0.7 ? taxStep(c, 'income', 0.005) : spendStep(c, 'civilServiceWages', 0.97);
    if (step) out.push(step);
  } else if (balance > 0.01 && random() < 0.3) {
    const step = random() < 0.5 ? taxStep(c, 'income', -0.005) : spendStep(c, 'healthcare', 1.02);
    if (step) out.push(step);
  }

  // 2. De ontevredenste groep tegemoetkomen.
  if (c.politics.popularity < 50 && random() < 0.5) {
    const group = [...GROUP_IDS].sort((a, b) => countryGroupSatisfaction(c, a) - countryGroupSatisfaction(c, b))[0]!;
    const wish = [...c.wishes[group].wishes]
      .filter((w) => w.factor.kind === 'tax' || w.factor.kind === 'spending')
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];
    if (wish?.factor.kind === 'spending') out.push(spendStep(c, wish.factor.category, 1.02));
    if (wish?.factor.kind === 'tax' && wish.weight < 0) {
      const tax = wish.factor.tax;
      const value = Math.max(0, Math.round((c.policy.taxes[tax] - (tax === 'excise' ? 0.05 : 0.005)) * 1000) / 1000);
      out.push({ type: 'setTaxRate', countryId: c.id, tax, value });
    }
  }

  // 3. Af en toe een wet richting de publieke opinie.
  if (random() < 0.12) {
    const law = [...LAW_IDS].sort(
      (a, b) => Math.abs(c.opinion[b] - c.laws[b]) - Math.abs(c.opinion[a] - c.laws[a]),
    )[0]!;
    const gap = c.opinion[law] - c.laws[law];
    if (Math.abs(gap) >= 0.6) {
      const value = c.laws[law] + Math.sign(gap);
      if (value >= 0 && value < LAWS[law].options.length) out.push({ type: 'setLaw', countryId: c.id, law, value });
    }
  }

  // 4. Bureaucratie in het midden houden.
  if (c.politics.bureaucracy > BUREAUCRACY_HIGH) out.push({ type: 'changeBureaucracy', countryId: c.id, direction: 'down' });
  if (c.politics.bureaucracy < BUREAUCRACY_LOW) out.push({ type: 'changeBureaucracy', countryId: c.id, direction: 'up' });

  // 5. Diplomatie: sancties tegen vijanden, opheffen bij verbetering, buren te vriend houden.
  for (const other of world.countries) {
    if (other.id === c.id) continue;
    const relation = c.relations[other.id] ?? 0;
    const sanctioned = c.sanctions.includes(other.id);
    if (!sanctioned && relation < -60 && random() < 0.1) {
      out.push({ type: 'setSanctions', countryId: c.id, target: other.id, active: true });
    } else if (sanctioned && relation > -20 && random() < 0.2) {
      out.push({ type: 'setSanctions', countryId: c.id, target: other.id, active: false });
    }
  }
  if (random() < 0.25) {
    const friend = world.countries
      .filter((o) => o.id !== c.id && distanceKm(c.position, o.position) < 1500)
      .filter((o) => (c.relations[o.id] ?? 0) > -40 && (c.relations[o.id] ?? 0) < 60)
      .sort((a, b) => (c.relations[a.id] ?? 0) - (c.relations[b.id] ?? 0))[0];
    if (friend) out.push({ type: 'improveRelations', countryId: c.id, target: friend.id });
  }
  return out;
}

/** De besluiten van één bot voor vandaag: alleen wat met het vermogen te betalen is. */
export function botActions(world: WorldState, countryId: string): Action[] {
  const country = world.countries.find((c) => c.id === countryId);
  if (!country) return [];
  const chosen: Action[] = [];
  for (const action of wishes(world, country, randomFor(world, countryId))) {
    const plan = planActions(country, [...chosen, action]);
    const last = plan.events[plan.events.length - 1];
    if (last && last.type !== 'actionRejected') chosen.push(action);
  }
  return chosen;
}

/** De besluiten van alle bots (alle landen behalve die van spelers). */
export function allBotActions(world: WorldState, players: readonly string[]): Action[] {
  return world.countries.filter((c) => !players.includes(c.id)).flatMap((c) => botActions(world, c.id));
}
