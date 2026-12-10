// Hoofdscherm: kaart, bovenbalk en panelen. De interface verzamelt acties;
// alleen simulateDay verwerkt ze.

import { useMemo, useState } from 'react';
import { createInitialWorld } from '../data/initialWorld';
import type { Action } from '../sim/actions';
import { computeBudget } from '../sim/budget';
import { simulateDay } from '../sim/simulateDay';
import { MapView } from './map/MapView';
import { Newspaper } from './newspaper/Newspaper';
import { EconomyPanel } from './panels/EconomyPanel';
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
  economy: 'Economie',
  people: 'Bevolking',
  projects: 'Projecten',
};

function newGame(): SavedGame {
  return { world: createInitialWorld(Date.now() % 2 ** 31), report: null };
}

export function App() {
  const [game, setGame] = useState<SavedGame>(() => loadGame() ?? newGame());
  const [pending, setPending] = useState<Action[]>([]);
  const [tab, setTab] = useState<Tab | null>(null);
  const [paper, setPaper] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const country = game.world.countries[0]!;
  const plan = useMemo(() => makePlan(country, pending), [country, pending]);
  const preview = pending.length > 0 ? plan.country : null;
  const currentBudget = useMemo(() => computeBudget(country), [country]);
  const draftBudget = useMemo(() => computeBudget(plan.country), [plan]);
  const names = useMemo(
    () => Object.fromEntries(country.regions.map((r) => [r.id, r.name])),
    [country],
  );
  const region = country.regions.find((r) => r.id === selected);
  const find = <T extends { countryId: string }>(list: T[] | undefined) =>
    list?.find((x) => x.countryId === country.id);

  function nextDay() {
    const result = simulateDay(game.world, pending);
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
      <MapView selected={selected} onSelect={setSelected} names={names} />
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

      {paper && game.report && (
        <Newspaper report={game.report} country={country} onClose={() => setPaper(false)} />
      )}
    </>
  );
}
