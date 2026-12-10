// Een ander land, na een klik op de kaart of in het landenoverzicht. Hoe slechter
// de relatie, hoe minder je over het land te weten komt.

import { LAWS } from '../../data/laws';
import type { Action } from '../../sim/actions';
import { countryGdp, countryPopulation, countryUnemploymentRate } from '../../sim/aggregate';
import { actionCost } from '../../sim/capital';
import { LAW_IDS } from '../../sim/types';
import type { Country } from '../../sim/types';
import { formatEuro, formatInteger, formatPercent } from '../format';
import { findPending } from '../pendingActions';

interface Props {
  player: Country;
  country: Country;
  pending: readonly Action[];
  onToggle: (action: Action) => void;
}

/** Hoe zij over ons denken. */
export const relationOf = (country: Country, player: Country) => country.relations[player.id] ?? 0;

export function relationClass(value: number): string {
  return value >= 25 ? 'up' : value <= -25 ? 'down' : '';
}

export function CountryPanel({ player, country, pending, onToggle }: Props) {
  const relation = relationOf(country, player);
  const known = relation > -40;
  const improve: Action = { type: 'improveRelations', countryId: player.id, target: country.id };
  const sanctioned = player.sanctions.includes(country.id);
  const sanctions: Action = { type: 'setSanctions', countryId: player.id, target: country.id, active: !sanctioned };
  const improving = !!findPending(pending, 'improveRelations', (a) => a.target === country.id);
  const toggling = !!findPending(pending, 'setSanctions', (a) => a.target === country.id);
  const different = LAW_IDS.filter((id) => country.laws[id] !== player.laws[id]);
  const memberships = [country.eu && 'EU', country.nato && 'NAVO'].filter(Boolean).join(' · ');

  return (
    <>
      <table className="t">
        <tbody>
          <tr>
            <td>Leider</td>
            <td>{country.leader}</td>
          </tr>
          <tr>
            <td>Relatie met ons</td>
            <td className={relationClass(relation)}>{formatInteger(relation)}</td>
          </tr>
          {country.sanctions.includes(player.id) && (
            <tr>
              <td colSpan={2} className="down">
                Heeft sancties tegen ons
              </td>
            </tr>
          )}
          <tr>
            <td>Inwoners</td>
            <td>{formatInteger(countryPopulation(country))}</td>
          </tr>
          <tr>
            <td>Bbp</td>
            <td>{formatEuro(countryGdp(country))}</td>
          </tr>
          {known && (
            <>
              <tr>
                <td>Groei</td>
                <td>{formatPercent(country.economy.growthRate)}</td>
              </tr>
              <tr>
                <td>Werkloosheid</td>
                <td>{formatPercent(countryUnemploymentRate(country))}</td>
              </tr>
              <tr>
                <td>Inflatie</td>
                <td>{formatPercent(country.economy.inflation)}</td>
              </tr>
              <tr>
                <td>Populariteit leider</td>
                <td>{formatInteger(country.politics.popularity)}</td>
              </tr>
            </>
          )}
          {memberships && (
            <tr>
              <td>Lid van</td>
              <td>{memberships}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="actions">
        <button className={improving ? 'active' : ''} onClick={() => onToggle(improve)}>
          Relatie verbeteren <span className="muted">{formatInteger(actionCost(player, improve))}</span>
        </button>
        <button className={toggling ? 'active' : ''} onClick={() => onToggle(sanctions)}>
          {sanctioned ? 'Sancties opheffen' : 'Sancties instellen'}{' '}
          <span className="muted">{formatInteger(actionCost(player, sanctions))}</span>
        </button>
      </div>

      {known && different.length > 0 && (
        <>
          <h3>Anders dan bij ons</h3>
          <table className="t">
            <tbody>
              {different.map((id) => (
                <tr key={id}>
                  <td>{LAWS[id].name}</td>
                  <td>{LAWS[id].options[country.laws[id]]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
