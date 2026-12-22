import { useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { store } from '../data/store.js';
import { medicines, updatedAt } from '../data/stock.js';
import { daysSince, formatDate } from '../lib/hours.js';
import { Icon, T, useApp } from '../components/ui.jsx';
import { reveal } from '../lib/motion.js';

const hospital = store.type === 'hospital';
const PAGE = 10; // medicines added by each "Show more"
// The order makes only hospital pharmacies publish prices. Ordinary stores show no price.
const PRICES = hospital ? ['ptr', 'ptc'] : [];
const rupees = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const BADGE = {
  in: 'bg-success-c text-on-success-c',
  low: 'bg-warning-c text-on-warning-c',
  out: 'bg-error-c text-on-error-c',
};
const StatusBadge = ({ status }) => <span className={`chip ${BADGE[status]}`}><T k={`badge_${status}`} /></span>;

const wide = matchMedia('(min-width: 768px)');
const subscribeWide = (fn) => {
  wide.addEventListener('change', fn);
  return () => wide.removeEventListener('change', fn);
};

export default function Stock() {
  const { t } = useApp();
  const isWide = useSyncExternalStore(subscribeWide, () => wide.matches);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [tapped, setTapped] = useState(() => new Set());

  const q = query.trim().toLowerCase();
  const list = medicines.filter((m) =>
    (filter === 'all' || m.status === filter) && (!q || `${m.brand} ${m.generic || ''}`.toLowerCase().includes(q)));

  const visible = list.slice(0, shown);
  const rows = visible.map((m, i) => ({
    ...m,
    id: `medicine-${i}`,
    // Rows added by "Show more" arrive one after another
    ...(shown > PAGE && i >= shown - PAGE && { enter: 'rise', style: { animationDelay: `${Math.min(i - shown + PAGE, 6) * 50}ms` } }),
    open: tapped.has(m.brand) !== hospital, // a hospital's prices must be visible without a tap
    toggle: () => setTapped((old) => {
      const next = new Set(old);
      if (!next.delete(m.brand)) next.add(m.brand);
      return next;
    }),
  }));
  const loadMore = () => {
    flushSync(() => setShown(shown + PAGE));
    document.getElementById(`medicine-${shown}`)?.focus({ preventScroll: true }); // keyboard users continue from the first new one
  };

  if (!updatedAt) {
    return (
      <div className="card p-lg flex flex-col items-center gap-md text-center">
        <p className="text-body-md text-muted"><T k="noMatch" /></p>
        <a href={`tel:${store.phone.dial}`} className="btn-primary px-md py-sm rounded-lg text-label-lg">
          <Icon name="call" className="text-title-md" />
          <T k="call" />
        </a>
      </div>
    );
  }

  const age = daysSince(updatedAt);
  const { date, time } = formatDate(updatedAt);

  return (
    <div className="flex flex-col gap-md">
      <div className="card p-md md:px-lg flex flex-col md:flex-row md:items-center md:justify-between gap-sm md:gap-md">
        <div className="flex items-center justify-between md:justify-start gap-sm">
          <Icon name="update" className="hidden md:block text-headline-lg text-primary" />
          <p className="text-body-md tabular-nums">
            <T k="updated" short="updatedShort" />{' '}
            <strong className="font-semibold">{date}<span className="hidden md:inline">, {time}</span></strong>
          </p>
          <span className={`chip tabular-nums ${age > 7 ? 'bg-warning-c text-on-warning-c' : 'bg-tint text-on-tint'}`}>
            {age === 0 ? t('today') : age === 1 ? t('dayAgo') : t('daysAgo', { n: age })}
          </span>
        </div>
        <p className="flex items-center gap-sm text-label-sm text-muted">
          <span className="w-4 h-4 rounded-full bg-primary text-on-primary flex items-center justify-center">
            <Icon name="check" className="text-label-sm" />
          </span>
          <T k={store.type} />
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-md">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative flex items-center w-full md:max-w-md">
          <Icon name="search" className="absolute left-md text-headline-lg text-muted pointer-events-none" />
          {/* At least 16px on phones, otherwise iPhones zoom in when the box is tapped */}
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} aria-label={t('searchLabel')}
            placeholder={t(isWide ? 'search' : 'searchShort')} autoComplete="off" enterKeyHint="search"
            className="w-full pl-12 pr-md py-sm rounded border-line bg-card placeholder:text-muted text-[max(16px,0.875rem)] leading-5 md:text-body-md focus:border-primary focus:ring-2 focus:ring-primary" />
        </form>
        <div className="flex flex-wrap items-center gap-xs md:gap-sm" role="group" aria-label={t('filterLabel')}>
          {['all', 'in', 'low', 'out'].map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE); }}
              className={`btn tap px-md py-xs rounded-full text-label-sm ${filter === f ? 'bg-primary text-on-primary' : 'bg-track text-muted hover:bg-hover'}`}>
              {t(f, { n: medicines.length })}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && (
        <div className="rise card p-lg flex flex-col items-center gap-md text-center">
          <p className="text-body-md text-muted"><T k="noMatch" /></p>
          <a href={`tel:${store.phone.dial}`} className="btn-primary px-md py-sm rounded-lg text-label-lg">
            <Icon name="call" className="text-title-md" />
            <T k="call" />
          </a>
        </div>
      )}
      {list.length > 0 && (isWide ? <Table rows={rows} /> : <Cards rows={rows} />)}

      {hospital && <p className="text-label-sm text-muted"><T k="priceNote" /></p>}

      <div className="flex flex-col md:flex-row items-center justify-between gap-sm md:gap-md">
        <p role="status" className={list.length ? 'text-label-sm md:text-body-md text-muted tabular-nums' : 'sr-only'}>
          <T k="showing" v={{ n: visible.length, m: list.length }} />
        </p>
        {list.length > shown && (
          <button type="button" onClick={loadMore} className="btn-quiet bg-card w-full md:w-auto px-md py-sm rounded text-label-lg">
            <Icon name="expand_more" className="text-body-lg" />
            <T k="showMore" />
          </button>
        )}
      </div>
    </div>
  );
}

// A tap anywhere on the row opens it; the button inside is what keyboards and screen readers use
const Name = ({ m }) => (
  <>
    <h2 className="text-title-md">
      <button type="button" id={m.id} aria-expanded={m.open} className="text-left">{m.brand}</button>
    </h2>
    <div className="fold" data-open={!m.open || undefined}>
      <p className="text-body-md text-muted truncate">{m.generic}</p>
    </div>
  </>
);

const Arrow = ({ open }) => (
  <Icon name="expand_more" className={`text-title-md text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
);

const Details = ({ m }) => (
  <div className="fold" data-open={m.open || undefined}>
    <div>
      <dl className="pt-sm mt-xs border-t border-line grid md:grid-cols-2 gap-sm">
        {['generic', 'mfr', ...PRICES].map((k) => (
          <div key={k}>
            <dt className="text-label-sm text-muted"><T k={k} /></dt>
            <dd className="text-body-md tabular-nums">{PRICES.includes(k) ? (m[k] == null ? '–' : `₹${rupees.format(m[k])}`) : m[k] || '–'}</dd>
          </div>
        ))}
      </dl>
    </div>
  </div>
);

const Cards = ({ rows }) => (
  <ul className="flex flex-col gap-sm">
    {rows.map((m) => (
      <li key={m.brand} ref={reveal} style={m.style} className={`card defer-row p-md ${m.enter || ''}`}>
        <div onClick={m.toggle} className="-m-md p-md flex items-start justify-between gap-sm cursor-pointer">
          <div className="min-w-0"><Name m={m} /></div>
          <div className="flex items-center gap-xs shrink-0">
            <StatusBadge status={m.status} />
            <Arrow open={m.open} />
          </div>
        </div>
        <Details m={m} />
      </li>
    ))}
  </ul>
);

const Table = ({ rows }) => (
  <div className="card overflow-hidden">
    <table className="w-full text-left border-collapse">
      <thead className="bg-inset border-b border-line">
        <tr>
          {['colMedicine', 'colStatus'].map((k) => (
            <th key={k} scope="col" className="py-sm px-md text-label-sm text-muted"><T k={k} /></th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((m) => (
          <tr key={m.brand} onClick={m.toggle} style={m.style} className={`hover:bg-inset transition-colors cursor-pointer align-top ${m.enter || ''}`}>
            <td className="p-md">
              <Name m={m} />
              <Details m={m} />
            </td>
            <td className="p-md w-1/2">
              <div className="flex items-center justify-between gap-sm">
                <StatusBadge status={m.status} />
                <Arrow open={m.open} />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
