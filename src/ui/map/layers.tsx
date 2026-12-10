// De vaste lagen van de kaart. Ze veranderen (bijna) nooit en worden daarom
// alleen opnieuw getekend als hun eigenschappen veranderen.

import { memo, useEffect, useState } from 'react';
import map from '../../data/map/europe.json';

/** Niet-speelbare landen (Noord-Afrika, Kaukasus, enzovoort). */
export const LandLayer = memo(function LandLayer() {
  return (
    <>
      {map.land.map((c) => (
        <path key={c.id + c.d.length} d={c.d} className="land">
          <title>{c.name}</title>
        </path>
      ))}
    </>
  );
});

interface RegionProps {
  player: string;
  selectedRegion: string | null;
  selectedCountry: string | null;
  names: Record<string, string>;
}

/** Regio's van alle speelbare landen: je eigen land wit, de rest grijs. */
export const RegionLayer = memo(function RegionLayer(p: RegionProps) {
  return (
    <>
      {map.regions.map((r) => {
        let cls = r.country === p.player ? 'region own' : 'region other';
        if (r.country === p.selectedCountry) cls += ' picked';
        if (r.id === p.selectedRegion) cls += ' selected';
        return (
          <path key={r.id} d={r.d} className={cls} data-region={r.id} data-country={r.country}>
            <title>{p.names[r.id]}</title>
          </path>
        );
      })}
    </>
  );
});

export const WaterAndBorders = memo(function WaterAndBorders() {
  return (
    <>
      {map.lakes.map((d, i) => (
        <path key={i} d={d} className="lake" />
      ))}
      <path d={map.borders} className="border" />
    </>
  );
});

interface Infra {
  motorways: string;
  roads: string;
  rail: string;
}

/** Wegen en spoor. Groot bestand, dus pas laden als de kaart er al staat. */
export const InfraLayer = memo(function InfraLayer() {
  const [infra, setInfra] = useState<Infra | null>(null);
  useEffect(() => {
    let alive = true;
    void import('../../data/map/infra.json').then((m) => alive && setInfra(m.default));
    return () => {
      alive = false;
    };
  }, []);
  if (!infra) return null;
  return (
    <g className="infra">
      <path d={infra.roads} className="road" />
      <path d={infra.motorways} className="motorway" />
      <path d={infra.rail} className="rail-base" />
      <path d={infra.rail} className="rail-dash" />
    </g>
  );
});

/** Namen van grote steden in niet-speelbare landen. */
export function ForeignLabels({ upp }: { upp: number }) {
  if (upp > 0.9) return null;
  return (
    <g className="labels" style={{ fontSize: 11 * upp, strokeWidth: 3 * upp }}>
      {map.labels.map((l) => (
        <text key={l.name + l.x} x={l.x} y={l.y} className="label muted-label">
          {l.name}
        </text>
      ))}
    </g>
  );
}
