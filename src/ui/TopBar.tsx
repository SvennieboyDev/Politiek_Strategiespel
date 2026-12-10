import type { Country } from '../sim/types';
import { formatMonth } from './calendar';
import { formatInteger } from './format';

export type Tab = 'policy' | 'laws' | 'economy' | 'people' | 'projects' | 'countries';

const TABS: Array<[Tab, string]> = [
  ['policy', 'Beleid'],
  ['laws', 'Wetten'],
  ['economy', 'Economie'],
  ['people', 'Bevolking'],
  ['projects', 'Projecten'],
  ['countries', 'Landen'],
];

interface Props {
  country: Country;
  day: number;
  capitalLeft: number;
  tab: Tab | null;
  hasPaper: boolean;
  onTab: (tab: Tab | null) => void;
  onPaper: () => void;
  onNextDay: () => void;
  onNewGame: () => void;
}

export function TopBar(p: Props) {
  const { politics } = p.country;
  return (
    <div className="topbar">
      <span className="country">{p.country.name}</span>
      <span style={{ textTransform: 'capitalize' }}>{formatMonth(p.day)}</span>
      <Stat label="Populariteit" value={formatInteger(politics.popularity)} />
      <Stat
        label="Vermogen"
        value={`${formatInteger(p.capitalLeft)} / ${formatInteger(politics.capital)}`}
        warn={p.capitalLeft < 0}
      />
      <Stat label="Bureaucratie" value={formatInteger(politics.bureaucracy)} />
      <nav>
        {p.hasPaper && <button onClick={p.onPaper}>Krant</button>}
        {TABS.map(([id, label]) => (
          <button key={id} className={p.tab === id ? 'active' : ''} onClick={() => p.onTab(p.tab === id ? null : id)}>
            {label}
          </button>
        ))}
      </nav>
      <button className="primary" onClick={p.onNextDay}>
        Volgende dag
      </button>
      <button className="link" onClick={p.onNewGame}>
        Nieuw spel
      </button>
    </div>
  );
}

function Stat(props: { label: string; value: string; warn?: boolean }) {
  return (
    <span className="stat">
      <small>{props.label}</small>
      <span className={props.warn ? 'over' : ''}>{props.value}</span>
    </span>
  );
}
