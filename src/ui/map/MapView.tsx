// De kaart van Europa: je eigen land wit, andere landen grijs, water blauw.
// Slepen om te verschuiven, scrollen of +/- om te zoomen, klik op een provincie.

import { memo, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import map from '../../data/map/europe.json';

interface View {
  /** Middelpunt in kaartcoördinaten. */
  cx: number;
  cy: number;
  /** Kaarteenheden per schermpixel (kleiner = verder ingezoomd). */
  upp: number;
}

const MIN_UPP = 0.008;
const MAX_UPP = 2.5;

// Startbeeld: Nederland en de buurlanden.
const START = (() => {
  const xs = map.provinces.map((p) => p.cx);
  const ys = map.provinces.map((p) => p.cy);
  return {
    cx: (Math.min(...xs) + Math.max(...xs)) / 2,
    cy: (Math.min(...ys) + Math.max(...ys)) / 2,
    upp: 0.12,
  };
})();

interface Props {
  selected: string | null;
  onSelect: (regionId: string | null) => void;
  /** Naam per provincie-id, voor de tooltip. */
  names: Record<string, string>;
}

export function MapView({ selected, onSelect, names }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const [view, setView] = useState<View>(START);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => observer.disconnect();
  }, []);

  const vw = size.w * view.upp;
  const vh = size.h * view.upp;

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
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    setView((v) => ({ ...v, cx: v.cx - dx * v.upp, cy: v.cy - dy * v.upp }));
  }

  function onPointerUp(e: ReactPointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) return;
    const id = (e.target as Element).getAttribute('data-province');
    onSelect(id);
  }

  return (
    <div className="map" ref={ref}>
      <svg
        viewBox={`${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <StaticLayer />
        {map.provinces.map((p) => (
          <path
            key={p.id}
            d={p.d}
            data-province={p.id}
            className={p.id === selected ? 'province selected' : 'province'}
          >
            <title>{names[p.id]}</title>
          </path>
        ))}
        <Lakes />
      </svg>
      <div className="zoom">
        <button onClick={() => zoomAt(1 / 1.5)} aria-label="Inzoomen">
          +
        </button>
        <button onClick={() => zoomAt(1.5)} aria-label="Uitzoomen">
          −
        </button>
        <button onClick={() => setView(START)} aria-label="Terug naar Nederland">
          ⌂
        </button>
      </div>
    </div>
  );
}

/** De andere landen veranderen nooit; niet opnieuw tekenen bij elke zoomstap. */
const StaticLayer = memo(function StaticLayer() {
  return (
    <>
      {map.countries.map((c) => (
        <path key={c.id + c.d.length} d={c.d} className="country">
          <title>{c.name}</title>
        </path>
      ))}
    </>
  );
});

const Lakes = memo(function Lakes() {
  return (
    <>
      {map.lakes.map((d, i) => (
        <path key={i} d={d} className="lake" />
      ))}
    </>
  );
});
