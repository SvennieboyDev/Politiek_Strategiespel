// De dagkrant: de belangrijkste gebeurtenissen van de afgelopen maand.

import { countryUnemploymentRate } from '../../sim/aggregate';
import type { DayReport } from '../../sim/report';
import type { Country, WorldState } from '../../sim/types';
import { formatMonth } from '../calendar';
import { formatInteger, formatPercent } from '../format';
import { headlines } from './headlines';
import './newspaper.css';

export function Newspaper(props: {
  report: DayReport;
  world: WorldState;
  country: Country;
  onClose: () => void;
}) {
  const { report, country } = props;
  const [lead, ...rest] = headlines(report, country.id, props.world);
  const day = report.day + 1;

  return (
    <div className="paper-backdrop" onClick={props.onClose}>
      <article className="paper" onClick={(e) => e.stopPropagation()}>
        <header className="masthead">
          <div className="edition">
            <span>{formatMonth(day)}</span>
            <span>Editie {formatInteger(day)}</span>
          </div>
          <h1>Het Dagblad</h1>
        </header>
        {lead && (
          <section className="lead">
            <h2>{lead.title}</h2>
            {lead.body && <p>{lead.body}</p>}
          </section>
        )}
        <section className="columns">
          {rest.slice(0, 8).map((s, i) => (
            <div className="story" key={i}>
              <h3>{s.title}</h3>
              {s.body && <p>{s.body}</p>}
            </div>
          ))}
        </section>
        <footer className="figures">
          <span>Groei {formatPercent(country.economy.growthRate)}</span>
          <span>Werkloosheid {formatPercent(countryUnemploymentRate(country))}</span>
          <span>Inflatie {formatPercent(country.economy.inflation)}</span>
          <span>Populariteit {formatInteger(country.politics.popularity)}</span>
        </footer>
        <button className="paper-close" onClick={props.onClose} aria-label="Sluiten">
          ✕
        </button>
      </article>
    </div>
  );
}
