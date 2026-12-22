import { useState } from 'react';

// Small charts for the insight page, drawn with plain HTML so they stay sharp and readable.

export const fmt = (n) => Number(n).toLocaleString('en-IN');
export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// 0..max axis that ends on a round number
function roundUp(value) {
  if (value <= 5) return 5;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

// The exact numbers behind a chart, folded away under it
export function Numbers({ head, rows }) {
  return (
    <details className="mt-md text-label-sm text-muted group">
      <summary className="w-fit cursor-pointer select-none hover:text-primary">See numbers</summary>
      <table className="mt-sm w-full max-w-sm text-body-md">
        <thead>
          <tr className="text-left text-label-sm text-muted">
            <th className="py-xs font-medium">{head[0]}</th>
            <th className="py-xs font-medium text-right">{head[1]}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map(([name, value]) => (
            <tr key={name}>
              <td className="py-xs text-ink">{name}</td>
              <td className="py-xs text-right text-ink tabular-nums">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

// Vertical bars over a 0-based axis. data: [{ label, value, tip }]. The last bar can be marked.
export function Columns({ data, height = 176, markLast = false }) {
  const [active, setActive] = useState(null);
  const max = roundUp(Math.max(1, ...data.map((d) => d.value)));
  const top = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const every = data.length > 8 ? 3 : 1;

  return (
    <div className="grid grid-cols-[2rem_1fr] gap-x-sm">
      {/* axis: three quiet lines */}
      <div className="relative text-label-sm text-muted tabular-nums" style={{ height }}>
        {[1, 0.5, 0].map((f) => (
          <span key={f} className="absolute right-0 translate-y-1/2" style={{ bottom: `${f * 100}%` }}>{fmt(Math.round(max * f))}</span>
        ))}
      </div>
      <div className="relative" style={{ height }} onMouseLeave={() => setActive(null)}>
        {[1, 0.5, 0].map((f) => (
          <div key={f} className={`absolute inset-x-0 border-t ${f === 0 ? 'border-muted/40' : 'border-line/60'}`} style={{ bottom: `${f * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {data.map((d, i) => {
            const h = (d.value / max) * 100;
            const marked = markLast && i === data.length - 1;
            const labelled = (i === top || marked) && d.value > 0;
            return (
              <button key={d.label} type="button" tabIndex={0} aria-label={d.tip}
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                className="relative flex-1 h-full flex flex-col justify-end items-center outline-none focus-visible:bg-tint/40 rounded-sm">
                {labelled && <span className="mb-xs text-label-sm text-ink tabular-nums">{fmt(d.value)}</span>}
                <span className={`grow-bar block w-[min(30px,70%)] rounded-t-[4px] ${marked ? 'bg-primary' : 'bg-primary/55'} ${active === i ? 'brightness-90' : ''}`}
                  style={{ height: `${Math.max(h, d.value ? 1.5 : 0)}%`, animationDelay: `${i * 35}ms` }} />
              </button>
            );
          })}
        </div>
        {active !== null && (
          <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-inverse text-on-inverse px-sm py-xs text-label-sm whitespace-nowrap shadow-lg"
            style={{ left: `${((active + 0.5) / data.length) * 100}%`, bottom: `calc(${(data[active].value / max) * 100}% + 10px)` }}>
            {data[active].tip}
          </div>
        )}
      </div>
      <div />
      <div className="flex gap-[2px] mt-xs">
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 min-w-0 flex justify-center text-label-sm text-muted">
            <span className="whitespace-nowrap">{(data.length - 1 - i) % every === 0 ? d.label : ''}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// One whole split into a few parts, read at a glance. parts: [{ label, value, color }]
export function SegmentBar({ parts, unit }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  return (
    <div className="flex flex-col gap-md">
      <div className="flex h-12 gap-[2px] rounded-md overflow-hidden bg-track" role="img"
        aria-label={parts.map((p) => `${p.label}: ${p.value}`).join(', ')}>
        {total > 0 && parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.label} title={`${p.label}: ${fmt(p.value)} ${unit}`} className="grow-bar-x h-full first:rounded-l-md last:rounded-r-md"
            style={{ flexGrow: p.value, background: p.color }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-md gap-y-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-start gap-sm">
            <span className="mt-[5px] w-3 h-3 rounded-sm shrink-0" style={{ background: p.color }} />
            <span className="flex flex-col">
              <span className="text-body-md text-ink">{p.label}</span>
              <span className="text-label-sm text-muted tabular-nums">{fmt(p.value)} {unit} · {percent(p.value, total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A name, a bar and a figure per row, bars aligned. rows: [{ label, value, note }]
export function BarList({ rows, max, color = 'rgb(var(--primary))', figure = (r) => fmt(r.value) }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map((r, i) => (
        <li key={r.label} className="grid grid-cols-[minmax(7rem,9rem)_1fr_auto] items-center gap-sm">
          <span className="text-body-md text-ink truncate" title={r.label}>{r.label}</span>
          <span className="h-3 rounded-full bg-track overflow-hidden">
            <span className="grow-bar-x block h-full rounded-full" style={{ width: `${(r.value / top) * 100}%`, background: color, animationDelay: `${i * 40}ms` }} />
          </span>
          <span className="text-label-sm text-ink tabular-nums text-right min-w-[3.5rem]">
            {figure(r)}
            {r.note && <span className="block text-muted">{r.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
