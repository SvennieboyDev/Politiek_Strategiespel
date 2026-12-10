// De kaart van Europa: je eigen land wit, andere landen grijs, water blauw.
// Slepen om te verschuiven, scrollen of +/- om te zoomen. Klik op een regio,
// een stad of een ander land.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import map from '../../data/map/europe.json';
import type { WorldState } from '../../sim/types';
import { CityLayer } from './CityLayer';
import { ForeignLabels, InfraLayer, LandLayer, RegionLayer, WaterAndBorders } from './layers';
import { ProjectLayer } from './ProjectLayer';

interface View {
  /** Middelpunt in kaartcoördinaten. */
  cx: number;
  cy: number;
  /** Kaarteenheden per schermpixel (kleiner = verder ingezoomd). */
  upp: number;
}

export type Selection =
  | { kind: 'region'; id: string }
  | { kind: 'city'; id: string }
  | { kind: 'country'; id: string };

const MIN_UPP = 0.008;
const MAX_UPP = 2.5;

function startView(countryId: string): View {
  const own = map.regions.filter((r) => r.country === countryId);
  const xs = own.map((r) => r.cx);
  const ys = own.map((r) => r.cy);
  return {
    cx: (Math.min(...xs) + Math.max(...xs)) / 2,
    cy: (Math.min(...ys) + Math.max(...ys)) / 2,
    upp: 0.12,
  };
}

interface Props {
  world: WorldState;
  selection: Selection | null;
  onSelect: (selection: Selection | null) => void;
  showPlanned: boolean;
}

export function MapView({ world, selection, onSelect, showPlanned }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const start = useMemo(() => startView(world.playerCountryId), [world.playerCountryId]);
  const [view, setView] = useState<View>(start);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => observer.disconnect();
  }, []);

  const names = useMemo(() => {
    const out: Record<string, string> = {};
    for (const c of world.countries) for (const r of c.regions) out[r.id] = `${r.name} (${c.name})`;
    return out;
  }, [world.countries]);

  const player = world.countries.find((c) => c.id === world.playerCountryId)!;
  const vw = size.w * view.upp;
  const vh = size.h * view.upp;
  // Hoe ver ingezoomd: bepaalt welke wegen zichtbaar zijn.
  const zoomClass = view.upp > 0.6 ? 'far' : view.upp > 0.2 ? 'mid' : 'near';

  const selectedRegion = selection?.kind === 'region' ? selection.id : null;
  const selectedCity = selection?.kind === 'city' ? selection.id : null;
  const selectedCountry = selection?.kind === 'country' ? selection.id : null;

  function zoomAt(factor: number, px = size.w / 2, py = size.h / 2) {
    setView((v) => {
      const upp = Math.min(MAX_UPP, Math.max(MIN_UPP, v.upp * factor));
      // Het punt onder de muis blijft op zijn plaats.
      const mx = v.cx + (px - size.w / 2) * v.upp;
      const my = v.cy + (py - size.h / 2) * v.upp;
      return { cx: mx - (px - size.w / 2) * upp, cy: my - (py - size.h / 2) * upp, upp };
    });
  }

  function onWheel(e: ReactWheelEvent) {
    const rect = ref.current!.getBoundingClientRect();
    zoomAt(Math.exp(e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
  }

  function onPointerDown(e: ReactPointerEvent) {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  }

  function onPointerMove(e: ReactPointerEvent) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    setView((v) => ({ ...v, cx: v.cx - dx * v.upp, cy: v.cy - dy * v.upp }));
  }

  function onPointerUp(e: ReactPointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) return;
    const el = e.target as Element;
    const city = el.getAttribute('data-city');
    const region = el.getAttribute('data-region');
    const country = el.getAttribute('data-country');
    if (city) onSelect({ kind: 'city', id: city });
    else if (region && country === world.playerCountryId) onSelect({ kind: 'region', id: region });
    else if (country) onSelect({ kind: 'country', id: country });
    else onSelect(null);
  }

  return (
    <div className={`map ${zoomClass}`} ref={ref}>
      <svg
        viewBox={`${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        style={{ ['--upp' as string]: view.upp }}
      >
        <LandLayer />
        <RegionLayer
          player={world.playerCountryId}
          selectedRegion={selectedRegion}
          selectedCountry={selectedCountry}
          names={names}
        />
        <WaterAndBorders />
        <InfraLayer />
        <ProjectLayer country={player} upp={view.upp} showPlanned={showPlanned} />
        <ForeignLabels upp={view.upp} />
        <CityLayer world={world} upp={view.upp} selected={selectedCity} />
      </svg>
      <div className="zoom">
        <button onClick={() => zoomAt(1 / 1.5)} aria-label="Inzoomen">
          +
        </button>
        <button onClick={() => zoomAt(1.5)} aria-label="Uitzoomen">
          −
        </button>
        <button onClick={() => setView(start)} aria-label="Terug naar je land">
          ⌂
        </button>
      </div>
    </div>
  );
}
