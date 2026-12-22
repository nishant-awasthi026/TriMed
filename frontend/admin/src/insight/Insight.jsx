import { useEffect, useState } from 'react';
import { Icon, Logo, Spinner } from '../admin/ui.jsx';
import IndiaMap from './IndiaMap.jsx';
import { BarList, Columns, Numbers, SegmentBar, fmt, percent } from './charts.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (day) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

function ago(iso) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.round(minutes / 60)} h ago`;
}

// Counts up to the number once when the page opens, so the eye lands on the headline numbers
function CountUp({ value }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || value < 10) return setShown(value);
    let frame;
    const start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / 700);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return fmt(shown);
}

function Kpi({ label, value, suffix = '', note, meter }) {
  return (
    <div className="card p-md flex flex-col gap-xs">
      <p className="text-label-sm text-muted">{label}</p>
      <p className="font-headline text-display-sm tabular-nums"><CountUp value={value} />{suffix}</p>
      {meter !== undefined && (
        <span className="h-1.5 rounded-full bg-track overflow-hidden">
          <span className="grow-bar-x block h-full rounded-full bg-primary" style={{ width: `${meter}%` }} />
        </span>
      )}
      <p className="text-label-sm text-muted">{note}</p>
    </div>
  );
}

function Panel({ title, lead, children, className = '' }) {
  return (
    <section className={`card p-md md:p-lg flex flex-col gap-md ${className}`}>
      <div>
        <h2 className="text-title-md">{title}</h2>
        {lead && <p className="text-body-md text-muted text-pretty">{lead}</p>}
      </div>
      {children}
    </section>
  );
}

function Growth({ thisWeek, lastWeek }) {
  if (!lastWeek) return <span className="text-muted">{fmt(thisWeek)} new this week</span>;
  const change = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
  const up = change >= 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-xs">
      <span className={`chip ${up ? 'bg-success-c text-on-success-c' : 'bg-error-c text-on-error-c'}`}>
        <Icon name="arrow_upward" className={`text-body-md ${up ? '' : 'rotate-180'}`} />{Math.abs(change)}%
      </span>
      <span className="text-muted">{fmt(thisWeek)} new this week</span>
    </span>
  );
}

// Fresh lists are dark teal, old ones fade out, "never" is grey
const FRESH = ['#005454', '#3d8786', '#8dbab9', '#d3dbda'];
const STATUS = { in: '#15803d', low: '#d97706', out: '#dc2626' };

export default function Insight({ data, busy, onRefresh, onLock }) {
  const t = data.totals;
  const f = data.freshness;
  const freshShare = percent(f.week, t.live);
  const topCity = data.cities[0];
  const weakest = data.missing[0];

  return (
    <div className="min-h-dvh">
      <header className="max-w-6xl mx-auto px-md md:px-lg h-16 flex items-center justify-between gap-md">
        <div className="flex items-center gap-sm min-w-0">
          <Logo className="w-9 h-9" />
          <div className="min-w-0">
            <p className="font-headline text-headline-md leading-6">Insight</p>
            <p className="text-label-sm text-muted truncate">TriMed Solutions · only you can see this page</p>
          </div>
        </div>
        <div className="flex items-center gap-xs">
          <span className="hidden sm:inline text-label-sm text-muted">Updated {ago(data.generatedAt)}</span>
          <button type="button" onClick={onRefresh} disabled={busy} className="icon-btn" aria-label="Refresh">
            {busy ? <Spinner /> : <Icon name="refresh" className="text-headline-md" />}
          </button>
          <button type="button" onClick={onLock} className="btn-ghost pill"><Icon name="lock" className="text-title-md" />Lock</button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-md md:px-lg pb-16 flex flex-col gap-lg">
        {/* Where the shops are */}
        <section className="card overflow-hidden grid md:grid-cols-[1.3fr_1fr]">
          <div className="p-md md:p-lg bg-inset/60">
            <IndiaMap cities={data.cities} />
          </div>
          <div className="p-md md:p-lg flex flex-col gap-lg">
            <div>
              <p className="text-label-sm text-muted">Live medical shop websites</p>
              <p className="font-headline text-[3.5rem] leading-[3.75rem] tracking-[-0.02em] tabular-nums"><CountUp value={t.live} /></p>
              <p className="text-body-lg text-muted">
                in {fmt(t.cities)} {t.cities === 1 ? 'city' : 'cities'}
                {topCity && <>, most in <span className="text-ink">{topCity.city}</span></>}
              </p>
            </div>
            <div className="flex flex-col gap-sm">
              <h2 className="text-title-md">Top cities</h2>
              {data.cities.length ? (
                <BarList rows={data.cities.slice(0, 8).map((c) => ({ label: c.city, value: c.shops, note: `${fmt(c.activeWeek)} active` }))} />
              ) : (
                <p className="text-body-md text-muted">No live shops yet. Cities show here once shops submit their details.</p>
              )}
            </div>
            <ul className="mt-auto flex flex-col gap-xs text-label-sm text-muted">
              <li className="flex items-center gap-sm"><span className="w-3 h-3 rounded-full bg-primary/80" /><span className="w-4 h-4 rounded-full bg-primary/80" />Bigger dot, more shops in that city</li>
              <li className="flex items-center gap-sm"><span className="w-3 h-3 rounded-full bg-primary ring-4 ring-primary/20" />Soft ring: a shop there updated stock this week</li>
            </ul>
          </div>
        </section>

        {/* Headline numbers */}
        <section className="grid grid-cols-2 lg:grid-cols-6 gap-sm md:gap-md">
          <Kpi label="Shops signed up" value={t.shops} note={<Growth thisWeek={t.newThisWeek} lastWeek={t.newLastWeek} />} />
          <Kpi label="Websites live" value={t.live} note={`${percent(t.live, t.shops)}% of sign-ups`} />
          <Kpi label="Updated this week" value={t.activeWeek} note={`${t.activeShare}% of live shops`} />
          <Kpi label="Medicines listed" value={t.medicines} note={`${fmt(t.avgMedicines)} per shop on average`} />
          <Kpi label="Profile complete" value={t.avgCompletion} suffix="%" meter={t.avgCompletion} note="average across shops" />
          <Kpi label="Hindi pages" value={t.hindiShare} suffix="%" note="of live shops added Hindi" />
        </section>

        <div className="grid lg:grid-cols-2 gap-lg">
          <Panel title="New shops per week" lead={`${fmt(data.signupsByWeek.at(-1)?.count || 0)} shops joined since Monday. The dark bar is this week, still counting.`}>
            <Columns markLast data={data.signupsByWeek.map((w, i) => ({
              label: i === data.signupsByWeek.length - 1 ? 'Now' : shortDate(w.week),
              value: w.count,
              tip: `Week of ${shortDate(w.week)}: ${fmt(w.count)} new ${w.count === 1 ? 'shop' : 'shops'}`,
            }))} />
            <Numbers head={['Week starting', 'New shops']} rows={data.signupsByWeek.map((w) => [shortDate(w.week), fmt(w.count)])} />
          </Panel>

          <Panel title="Shop journey" lead={`${percent(t.live, t.shops)}% of shops that sign up put their website live.`}>
            <BarList max={Math.max(1, t.shops)} rows={data.funnel.map((s) => ({ label: s.label, value: s.count, note: `${percent(s.count, t.shops)}%` }))} />
            <Numbers head={['Step', 'Shops']} rows={data.funnel.map((s) => [s.label, fmt(s.count)])} />
          </Panel>

          <Panel title="Is the medicine list fresh?" lead={`${freshShare}% of live shops updated their stock in the last 7 days.`}>
            <SegmentBar unit="shops" parts={[
              { label: 'This week', value: f.week, color: FRESH[0] },
              { label: '8 to 30 days ago', value: f.month, color: FRESH[1] },
              { label: 'Over 30 days ago', value: f.older, color: FRESH[2] },
              { label: 'No stock yet', value: f.never, color: FRESH[3] },
            ]} />
          </Panel>

          <Panel title="Stock status today" lead={`${fmt(data.stockMix.out)} medicines are out of stock across all shops.`}>
            <SegmentBar unit="medicines" parts={[
              { label: 'In stock', value: data.stockMix.in, color: STATUS.in },
              { label: 'Low', value: data.stockMix.low, color: STATUS.low },
              { label: 'Out of stock', value: data.stockMix.out, color: STATUS.out },
            ]} />
          </Panel>

          <Panel title="Medicines per live shop" lead={`Shops with stock list ${fmt(t.avgMedicines)} medicines on average.`}>
            <Columns data={data.medicinesPerShop.map((b) => ({ label: b.label, value: b.count, tip: `${b.label} medicines: ${fmt(b.count)} ${b.count === 1 ? 'shop' : 'shops'}` }))} />
            <Numbers head={['Medicines', 'Shops']} rows={data.medicinesPerShop.map((b) => [b.label, fmt(b.count)])} />
          </Panel>

          <Panel title="Profile completion" lead={`The average shop has filled ${t.avgCompletion}% of its profile.`}>
            <Columns data={data.completion.map((b) => ({ label: `${b.label}%`, value: b.count, tip: `${b.label}% complete: ${fmt(b.count)} ${b.count === 1 ? 'shop' : 'shops'}` }))} />
            <Numbers head={['Profile', 'Shops']} rows={data.completion.map((b) => [`${b.label}%`, fmt(b.count)])} />
          </Panel>

          <Panel title="What live shops skip most" lead={weakest && t.live ? `${percent(weakest.shops, t.live)}% of live shops have no ${weakest.label.toLowerCase()}. Worth a reminder.` : null}>
            <BarList max={Math.max(1, t.live)} color="rgb(var(--muted) / 0.55)" rows={data.missing.slice(0, 6).map((m) => ({ label: m.label, value: m.shops, note: `${percent(m.shops, t.live)}%` }))} />
          </Panel>

          <Panel title="Most listed medicines" lead={data.topMedicines[0] ? `${data.topMedicines[0].name} is in ${fmt(data.topMedicines[0].shops)} shops.` : 'No medicines yet.'}>
            <BarList rows={data.topMedicines.map((m) => ({ label: m.name, value: m.shops }))} figure={(r) => `${fmt(r.value)} shops`} />
          </Panel>
        </div>

        <p className={`chip self-start ${t.stuck ? 'bg-warning-c text-on-warning-c' : 'bg-success-c text-on-success-c'}`}>
          <Icon name={t.stuck ? 'warning' : 'cloud_done'} className="text-body-md" />
          {t.stuck ? `${fmt(t.stuck)} ${t.stuck === 1 ? 'shop has' : 'shops have'} changes waiting to go live` : 'Every website is up to date'}
        </p>
      </main>
    </div>
  );
}
