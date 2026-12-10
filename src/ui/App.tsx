// Hoofdscherm: kaart, bovenbalk en panelen. De interface verzamelt acties;
// alleen simulateDay verwerkt ze.

import { useMemo, useState } from 'react';
import { createInitialWorld } from '../data/initialWorld';
import type { Action } from '../sim/actions';
import type { Country } from '../sim/types';
import { computeBudget } from '../sim/budget';
import { allBotActions } from '../sim/bots';
import { simulateDay } from '../sim/simulateDay';
import { MapView } from './map/MapView';
import type { Selection } from './map/MapView';
import { Newspaper } from './newspaper/Newspaper';
import { CityPanel } from './panels/CityPanel';
import { CountriesPanel } from './panels/CountriesPanel';
import { CountryPanel } from './panels/CountryPanel';
import { EconomyPanel } from './panels/EconomyPanel';
import { LawsPanel } from './panels/LawsPanel';
import { Panel } from './panels/Panel';
import { PeoplePanel } from './panels/PeoplePanel';
import { PolicyPanel } from './panels/PolicyPanel';
import { ProjectsPanel } from './panels/ProjectsPanel';
import { ProvincePanel } from './panels/ProvincePanel';
import { toggleAction, upsertAction } from './pendingActions';
import { makePlan } from './plan';
import { clearGame, loadGame, saveGame } from './storage';
import type { SavedGame } from './storage';
import { TopBar } from './TopBar';
import type { Tab } from './TopBar';

const TITLES: Record<Tab, string> = {
  policy: 'Beleid',
  laws: 'Wetten',
  economy: 'Economie',
  people: 'Bevolking',
  projects: 'Projecten',
  countries: 'Landen',
};

function newGame(): SavedGame {
  return { world: createInitialWorld(Date.now() % 2 ** 31), report: null };
}

export function App() {
  const [game, setGame] = useState<SavedGame>(() => loadGame() ?? newGame());
  const [pending, setPending] = useState<Action[]>([]);
  const [tab, setTab] = useState<Tab | null>(null);
  const [paper, setPaper] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(null);

  const world = game.world;
  const country = world.countries.find((c) => c.id === world.playerCountryId)!;
  const plan = useMemo(() => makePlan(country, pending), [country, pending]);
  const preview = pending.length > 0 ? plan.country : null;
  const currentBudget = useMemo(() => computeBudget(country), [country]);
  const draftBudget = useMemo(() => computeBudget(plan.country), [plan]);
  const region = selected?.kind === 'region' ? country.regions.find((r) => r.id === selected.id) : undefined;
  const other = selected?.kind === 'country' ? world.countries.find((c) => c.id === selected.id) : undefined;
  const city = selected?.kind === 'city' ? findCity(world.countries, selected.id) : undefined;
  const find = <T extends { countryId: string }>(list: T[] | undefined) =>
    list?.find((x) => x.countryId === country.id);

  function nextDay() {
    const bots = allBotActions(game.world, [country.id]);
    const result = simulateDay(game.world, [...pending, ...bots]);
    const next = { world: result.world, report: result.report };
    setGame(next);
    saveGame(next);
    setPending([]);
    setPaper(true);
  }

  function restart() {
    if (!window.confirm('Nieuw spel beginnen? Je huidige spel gaat verloren.')) return;
    clearGame();
    setGame(newGame());
    setPending([]);
    setPaper(false);
    setTab(null);
  }

  const onChange = (action: Action) => setPending((p) => upsertAction(p, action, country));
  const onToggle = (action: Action) => setPending((p) => toggleAction(p, action));

  return (
    <>
      <MapView world={world} selection={selected} onSelect={setSelected} showPlanned={tab === 'projects'} />
      <TopBar
        country={country}
        day={game.world.day}
        capitalLeft={plan.capitalLeft}
        tab={tab}
        hasPaper={game.report !== null}
        onTab={setTab}
        onPaper={() => setPaper(true)}
        onNextDay={nextDay}
        onNewGame={restart}
      />

      {tab && (
        <Panel title={TITLES[tab]} onClose={() => setTab(null)}>
          {tab === 'policy' && (
            <PolicyPanel
              country={country}
              pending={pending}
              plan={plan}
              draftBudget={draftBudget}
              onChange={onChange}
              onToggle={onToggle}
            />
          )}
          {tab === 'laws' && <LawsPanel country={country} pending={pending} plan={plan} onChange={onChange} />}
          {tab === 'countries' && (
            <CountriesPanel
              countries={world.countries}
              player={country}
              onSelect={(id) => setSelected({ kind: 'country', id })}
            />
          )}
          {tab === 'economy' && (
            <EconomyPanel
              country={country}
              preview={preview}
              economy={find(game.report?.economies)}
              budget={find(game.report?.budgets)}
              current={currentBudget}
              draft={preview ? draftBudget : null}
            />
          )}
          {tab === 'people' && (
            <PeoplePanel country={country} preview={preview} report={find(game.report?.satisfaction)} />
          )}
          {tab === 'projects' && (
            <ProjectsPanel country={country} pending={pending} plan={plan} onChange={onChange} />
          )}
        </Panel>
      )}

      {region && (
        <Panel title={region.name} side="right" onClose={() => setSelected(null)}>
          <ProvincePanel country={country} region={region} />
        </Panel>
      )}

      {other && (
        <Panel title={other.name} side="right" onClose={() => setSelected(null)}>
          <CountryPanel player={country} country={other} pending={pending} onToggle={onToggle} />
        </Panel>
      )}

      {city && (
        <Panel title={city.city.name} side="right" onClose={() => setSelected(null)}>
          <CityPanel {...city} />
        </Panel>
      )}

      {paper && game.report && (
        <Newspaper report={game.report} world={world} country={country} onClose={() => setPaper(false)} />
      )}
    </>
  );
}

function findCity(countries: readonly Country[], id: string) {
  for (const country of countries)
    for (const region of country.regions)
      for (const city of region.cities) if (city.id === id) return { city, region, country };
  return undefined;
}
