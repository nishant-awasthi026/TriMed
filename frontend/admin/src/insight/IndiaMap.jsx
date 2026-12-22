import { useMemo, useState } from 'react';
import { INDIA, MAP, STATES, project } from './indiaMap.js';
import { locate } from './places.js';
import { fmt } from './charts.jsx';

// India with one dot per city. Dot area grows with the number of shops.
// Cities where a shop updated stock this week get a soft pulse.
export default function IndiaMap({ cities }) {
  const [active, setActive] = useState(null);

  const { points, unplaced } = useMemo(() => {
    const placed = [];
    let missing = 0;
    for (const c of cities) {
      const at = locate(c.city, c.pincode);
      if (!at) { missing += c.shops; continue; }
      const [x, y] = project(at[0], at[1]);
      placed.push({ ...c, x, y });
    }
    // big dots first, so small ones stay on top and can be hovered
    placed.sort((a, b) => b.shops - a.shops);
    return { points: placed, unplaced: missing };
  }, [cities]);

  const max = Math.max(1, ...points.map((p) => p.shops));
  const radius = (n) => 9 + 26 * Math.sqrt(n / max);
  // Only the biggest city gets a name, above its dot. Dots sit close together,
  // so more names would point at the wrong dot. The list beside the map has the rest.
  const top = points[0];
  const tip = active && points.find((p) => p.city === active);

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} className="w-full h-auto" role="img"
        aria-label={`Map of India with shops in ${points.length} cities`}>
        <path d={INDIA} fill="rgb(var(--tint))" />
        <path d={STATES} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={INDIA} fill="none" stroke="rgb(var(--primary) / 0.35)" strokeWidth="1.6" strokeLinejoin="round" />

        {points.map((p) => (
          <g key={p.city} onMouseEnter={() => setActive(p.city)} onFocus={() => setActive(p.city)} onBlur={() => setActive(null)}
            tabIndex={0} role="button" aria-label={`${p.city}: ${p.shops} shops`} className="outline-none cursor-default">
            {p.activeWeek > 0 && <circle className="map-pulse" cx={p.x} cy={p.y} r={radius(p.shops)} fill="rgb(var(--primary))" />}
            <circle cx={p.x} cy={p.y} r={radius(p.shops)} fill="rgb(var(--primary))" fillOpacity={active === p.city ? 1 : 0.82}
              stroke="#fff" strokeWidth="3" />
            {/* bigger invisible ring = easier to hover */}
            <circle cx={p.x} cy={p.y} r={radius(p.shops) + 10} fill="transparent" />
          </g>
        ))}

        {top && (
          <text x={top.x} y={top.y - radius(top.shops) - 12} textAnchor="middle" className="pointer-events-none"
            fill="rgb(var(--ink))" stroke="#fff" strokeWidth="6" paintOrder="stroke" fontSize="26" fontWeight="600">
            {top.city}
          </text>
        )}
      </svg>

      {tip && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-inverse text-on-inverse px-sm py-xs shadow-lg whitespace-nowrap"
          style={{ left: `${(tip.x / MAP.width) * 100}%`, top: `calc(${(tip.y / MAP.height) * 100}% - ${radius(tip.shops) / 2 + 10}px)` }}>
          <p className="text-title-md">{tip.city}</p>
          <p className="text-label-sm opacity-90 tabular-nums">
            {fmt(tip.shops)} {tip.shops === 1 ? 'shop' : 'shops'} · {fmt(tip.activeWeek)} updated this week · {fmt(tip.medicines)} medicines
          </p>
        </div>
      )}

      {unplaced > 0 && (
        <p className="mt-xs text-label-sm text-muted">{fmt(unplaced)} {unplaced === 1 ? 'shop is' : 'shops are'} not on the map (city not recognised).</p>
      )}
    </div>
  );
}

