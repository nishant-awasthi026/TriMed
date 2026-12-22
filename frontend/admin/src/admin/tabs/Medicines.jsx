import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { loadCatalog } from '../lib/chunks.js';
import { daysSince, agoText } from '../lib/time.js';
import { Icon, Spinner, useToast } from '../ui.jsx';
import { useStock } from './medicines/useStock.js';
import Row from './medicines/Row.jsx';
import EditSheet from './medicines/EditSheet.jsx';
import PasteSheet from './medicines/PasteSheet.jsx';
import StarterSheet from './medicines/StarterSheet.jsx';

const PAGE = 60; // rows drawn at a time; more appear as you scroll

export default function Medicines({ account, refresh }) {
  const stock = useStock(account.storeId);
  const { items, unsaved } = stock;
  const say = useToast();

  const [query, setQuery] = useState('');
  const search = useDeferredValue(query.trim().toLowerCase()); // typing stays smooth on big lists
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [sheet, setSheet] = useState(null); // 'paste' | 'starter'
  const [catalog, setCatalog] = useState(null);
  const [active, setActive] = useState(0); // highlighted add option
  const [flashKey, setFlashKey] = useState(null);
  const input = useRef(null);

  // the catalog (composition + company for common names) loads the first time the box is used
  const warmCatalog = () => { if (!catalog) loadCatalog().then(setCatalog).catch(() => {}); };

  // "/" jumps to the box from anywhere (desktop)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { setShown(PAGE); }, [search, filter]);

  const names = useMemo(() => new Set(items.filter((m) => m.state !== 'removed').map((m) => m.name.toLowerCase())), [items]);

  const counts = useMemo(() => {
    const c = { all: 0, low: 0, out: 0, unsaved };
    for (const m of items) {
      if (m.state === 'removed') continue;
      c.all += 1;
      if (m.status === 'low') c.low += 1;
      if (m.status === 'out') c.out += 1;
    }
    return c;
  }, [items, unsaved]);

  const list = useMemo(() => items.filter((m) => {
    if (filter === 'unsaved' && !m.state) return false;
    if ((filter === 'low' || filter === 'out') && (m.status !== filter || m.state === 'removed')) return false;
    if (!search) return true;
    return m.name.toLowerCase().includes(search) || (m.generic || '').toLowerCase().includes(search) || (m.maker || '').toLowerCase().includes(search);
  }), [items, filter, search]);

  // ---------- add options for what is typed ----------
  const exact = search && items.find((m) => m.name.toLowerCase() === search && m.state !== 'removed');
  const options = useMemo(() => {
    if (search.length < 2 || exact) return [];
    const found = catalog ? catalog.suggest(search, 4, (key) => names.has(key)) : [];
    const typed = query.trim().replace(/\s+/g, ' ');
    const custom = found.some((m) => m.key === search) ? [] : [{ name: typed, generic: null, maker: null, custom: true }];
    return [...found, ...custom];
  }, [search, exact, catalog, names, query]);
  useEffect(() => { setActive(0); }, [options.length, search]);

  const flash = (key) => {
    setFlashKey(key);
    setTimeout(() => setFlashKey(null), 1400);
    requestAnimationFrame(() => document.getElementById(`row-${key}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  const addOne = (medicine) => {
    const result = stock.add([medicine]);
    setQuery('');
    input.current?.focus(); // ready for the next name straight away
    if (result.added.length) {
      const added = result.added[0];
      setFilter('all');
      flash(added.key);
      say(`Added ${added.name}`, { action: { label: 'Undo', run: () => stock.removeMany([added.key]) } });
    } else if (result.restored) {
      say(`${medicine.name} will stay in your list`);
    }
  };

  const addMany = (rows, status) => {
    const result = stock.add(rows, status);
    const n = result.added.length;
    if (n) {
      setFilter('all');
      say(`Added ${n} ${n === 1 ? 'medicine' : 'medicines'}${result.skipped.length ? ` · ${result.skipped.length} were already there` : ''}`, {
        action: { label: 'Undo', run: () => stock.removeMany(result.added.map((m) => m.key)) },
      });
    } else {
      say('All of them are already in your list');
    }
  };

  const onBoxKey = (e) => {
    if (e.key === 'ArrowDown' && options.length) { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    if (e.key === 'ArrowUp' && options.length) { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    if (e.key === 'Escape') setQuery('');
    if (e.key === 'Enter') {
      e.preventDefault();
      if (exact) { flash(exact.key); say(`${exact.name} is already in your list`); return; }
      if (options[active]) addOne(options[active]);
    }
  };

  // ---------- row actions (stable, so rows do not redraw) ----------
  const onEdit = useCallback((item) => setEditing(item), []);
  const showMore = useCallback(() => setShown((s) => s + PAGE), []);
  const onToggle = useCallback((key) => setSelected((old) => {
    const next = new Set(old);
    if (!next.delete(key)) next.add(key);
    return next;
  }), []);

  const removeWithUndo = (keys) => {
    const before = stock.draft;
    stock.removeMany(keys);
    say(keys.length === 1 ? 'Marked for removal' : `${keys.length} marked for removal`, { action: { label: 'Undo', run: () => stock.replaceDraft(before) } });
  };

  const nameTaken = (name, key) => items.some((m) => m.key !== key && m.state !== 'removed' && m.name.toLowerCase() === name.toLowerCase());

  const undoAll = () => {
    const before = stock.draft;
    stock.replaceDraft({ added: [], changed: {}, removed: [] });
    say('All unsaved changes undone', { action: { label: 'Bring back', run: () => stock.replaceDraft(before) } });
  };

  const save = async () => {
    try {
      const result = await stock.saveAll();
      refresh().catch(() => {});
      if (!account.hasDetails) say('Saved. Your website goes live after you submit shop details.');
      else say(result?.published ? 'Saved. Your website shows it within a minute.' : 'Saved. The website will update when you tap Try again at the top.');
    } catch (err) {
      say(err.message, { tone: 'error' });
    }
  };

  const endSelect = () => { setSelecting(false); setSelected(new Set()); };
  const bulkStatus = (status) => {
    stock.setStatusMany([...selected], status);
    say(`${selected.size} marked ${status === 'in' ? 'In stock' : status === 'low' ? 'Low' : 'Out'}`);
    endSelect();
  };

  // ---------- states ----------
  if (stock.loading) return <ListSkeleton />;
  if (stock.loadError) {
    return (
      <div className="card p-lg flex flex-col items-center gap-md text-center">
        <p className="text-body-md text-muted">{stock.loadError}</p>
        <button type="button" onClick={stock.reload} className="btn-primary pill"><Icon name="refresh" className="text-title-md" />Try again</button>
      </div>
    );
  }

  const visible = list.slice(0, shown);
  const isEmpty = counts.all === 0 && !items.length;
  const age = daysSince(stock.updatedAt);

  return (
    <div className="flex flex-col gap-md">
      {!isEmpty && unsaved === 0 && age !== null && age >= 7 && (
        <StaleCard days={age} onConfirm={async () => {
          try {
            await stock.confirm();
            refresh().catch(() => {});
            say('Confirmed. Your website shows today\'s date.');
          } catch (err) { say(err.message, { tone: 'error' }); }
        }} />
      )}

      {/* The job of this screen: find a medicine or add one. One box does both. */}
      <div className="sticky top-0 z-20 -mx-md px-md pt-sm pb-sm bg-surface/95 backdrop-blur flex flex-col gap-sm">
        <div className="relative">
          <Icon name="search" className="absolute left-md top-1/2 -translate-y-1/2 text-headline-md text-muted pointer-events-none" />
          <input ref={input} type="search" value={query} onChange={(e) => setQuery(e.target.value)} onFocus={warmCatalog} onKeyDown={onBoxKey}
            placeholder="Search or add a medicine" aria-label="Search or add a medicine" enterKeyHint="done"
            autoComplete="off" autoCorrect="off" spellCheck="false"
            className="field !pl-12 !pr-12 !min-h-[52px] !rounded-full shadow-sm" />
          {query && (
            <button type="button" onClick={() => { setQuery(''); input.current?.focus(); }} aria-label="Clear" className="icon-btn absolute right-1 top-1/2 -translate-y-1/2">
              <Icon name="close" className="text-headline-md" />
            </button>
          )}
        </div>

        {!isEmpty && (
          <div className="flex items-center gap-xs">
            <div role="group" aria-label="Show" className="flex-1 flex gap-xs overflow-x-auto no-scrollbar">
              {[['all', 'All'], ['low', 'Low'], ['out', 'Out'], ['unsaved', 'Unsaved']].map(([id, label]) => (
                (id !== 'unsaved' || counts.unsaved > 0) && (
                  <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(filter === id ? 'all' : id)}
                    className={`btn chip !py-1.5 ${filter === id ? 'bg-primary text-on-primary' : 'bg-track text-muted hover:bg-hover'}`}>
                    {label}<span className="tabular-nums opacity-80">{counts[id]}</span>
                  </button>
                )
              ))}
            </div>
            {selecting ? (
              <button type="button" onClick={() => setSelected(new Set(list.map((m) => m.key)))} className="btn-ghost chip !py-1.5">
                <Icon name="done_all" className="text-body-md" />All <span className="tabular-nums">{list.length}</span>
              </button>
            ) : (
              <button type="button" onClick={() => setSheet('paste')} className="btn-ghost chip !py-1.5" aria-label="Paste a list">
                <Icon name="content_paste" className="text-body-md" /><span className="hidden min-[420px]:inline">Paste list</span>
              </button>
            )}
            <button type="button" onClick={() => (selecting ? endSelect() : setSelecting(true))} aria-pressed={selecting}
              className={`btn chip !py-1.5 ${selecting ? 'bg-primary text-on-primary' : 'btn-ghost'}`}>
              <Icon name={selecting ? 'close' : 'check_box'} className="text-body-md" />{selecting ? 'Cancel' : 'Select'}
            </button>
          </div>
        )}
      </div>

      {options.length > 0 && (
        <section aria-label="Add to your list" className="card overflow-hidden">
          <p className="px-md pt-sm pb-xs text-label-sm text-muted">Add to your list · press Enter</p>
          <ul>
            {options.map((m, i) => (
              <li key={m.custom ? 'custom' : m.key}>
                <button type="button" onClick={() => addOne(m)} onPointerEnter={() => setActive(i)}
                  className={`w-full flex items-center gap-sm px-md py-sm text-left ${i === active ? 'bg-tint/50' : 'hover:bg-inset'}`}>
                  <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0"><Icon name="add" className="text-headline-md" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-title-md truncate">{m.custom ? <>Add “{m.name}”</> : m.name}</span>
                    <span className="block text-label-sm text-muted truncate">{m.custom ? 'Add composition later with the … button' : `${m.generic} · ${m.maker}`}</span>
                  </span>
                  {i === active && <Icon name="keyboard_return" className="hidden sm:block text-title-md text-muted" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isEmpty && !query && <EmptyStart onPaste={() => setSheet('paste')} onStarter={() => setSheet('starter')} onType={() => input.current?.focus()} />}

      {!isEmpty && (
        visible.length > 0 ? (
          <section aria-label="Your medicines">
            {search && <p className="px-xs pb-xs text-label-sm text-muted">In your list · {list.length}</p>}
            <ul className="card divide-y divide-line overflow-hidden">
              {visible.map((item) => (
                <Row key={item.key} item={item} selecting={selecting} selected={selected.has(item.key)} flash={flashKey === item.key}
                  onStatus={stock.setStatus} onEdit={onEdit} onRestore={stock.restore} onToggle={onToggle} />
              ))}
            </ul>
            {list.length > shown && <MoreRows onVisible={showMore} left={list.length - shown} />}
            <p className="pt-sm px-xs text-label-sm text-muted tabular-nums">
              {counts.all} medicines · last saved {agoText(stock.updatedAt)}
            </p>
          </section>
        ) : (
          !options.length && (
            <div className="card p-lg text-center text-body-md text-muted">
              {filter === 'all' ? 'No medicine matches.' : `No medicines marked ${filter === 'unsaved' ? 'as not saved' : filter === 'low' ? 'Low' : 'Out'}.`}
            </div>
          )
        )
      )}

      {/* bottom bar: bulk actions while selecting, otherwise Save */}
      {selecting ? (
        <BottomBar>
          <p className="text-body-md tabular-nums px-xs mr-auto"><strong>{selected.size}</strong> selected</p>
          <div className="flex items-center gap-xs">
            {[['in', 'In'], ['low', 'Low'], ['out', 'Out']].map(([s, label]) => (
              <button key={s} type="button" disabled={!selected.size} onClick={() => bulkStatus(s)} className="btn-quiet pill !px-3 min-[400px]:!px-md">{label}</button>
            ))}
            <button type="button" disabled={!selected.size} onClick={() => { removeWithUndo([...selected]); endSelect(); }} aria-label="Remove selected" className="icon-btn text-danger hover:bg-danger-c">
              <Icon name="delete" className="text-headline-md" />
            </button>
          </div>
        </BottomBar>
      ) : unsaved > 0 && (
        <BottomBar>
          <p className="text-body-md flex-1 pl-xs"><strong className="tabular-nums">{unsaved}</strong> {unsaved === 1 ? 'change' : 'changes'} not saved</p>
          <button type="button" onClick={undoAll} disabled={stock.saving} className="btn-ghost pill">Undo all</button>
          <button type="button" onClick={save} disabled={stock.saving} className="btn-primary pill">
            {stock.saving ? <><Spinner />Saving</> : <><Icon name="cloud_done" className="text-title-md" />Save</>}
          </button>
        </BottomBar>
      )}

      <EditSheet key={editing?.key} item={editing} onClose={() => setEditing(null)} onSave={stock.update}
        onRemove={(key) => removeWithUndo([key])} nameTaken={nameTaken} />
      <PasteSheet open={sheet === 'paste'} onClose={() => setSheet(null)} onAdd={addMany} existing={names} />
      <StarterSheet open={sheet === 'starter'} onClose={() => setSheet(null)} onAdd={addMany} existing={names} />
    </div>
  );
}

const BottomBar = ({ children }) => (
  <div className="fixed inset-x-0 bottom-0 z-40 px-md pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
    <div className="rise pointer-events-auto max-w-3xl mx-auto card shadow-xl p-xs flex flex-wrap items-center gap-xs">{children}</div>
  </div>
);

function MoreRows({ onVisible, left }) {
  const ref = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) onVisible(); }, { rootMargin: '600px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onVisible]);
  return <div ref={ref} className="py-md text-center text-label-sm text-muted tabular-nums">{left} more</div>;
}

function StaleCard({ days, onConfirm }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="card border-[rgb(var(--on-warning-c)/0.3)] bg-warning-c/60 p-md flex flex-col sm:flex-row sm:items-center gap-sm">
      <Icon name="schedule" className="hidden sm:block text-headline-lg text-on-warning-c" />
      <div className="flex-1">
        <p className="text-title-md text-on-warning-c">Stock last saved {days} days ago</p>
        <p className="text-body-md text-on-warning-c/80">The FSDA order asks for a weekly update. Change what is different below, or confirm nothing changed.</p>
      </div>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); }} className="btn-primary pill shrink-0">
        {busy ? <Spinner /> : <Icon name="done_all" className="text-title-md" />}
        Nothing changed
      </button>
    </div>
  );
}

function EmptyStart({ onPaste, onStarter, onType }) {
  return (
    <div className="card p-md sm:p-lg flex flex-col gap-md">
      <div>
        <h2 className="font-headline text-headline-md">Add your medicines</h2>
        <p className="text-body-md text-muted">Customers see this list with In stock, Low or Out. Pick the fastest way for you.</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-sm">
        {[
          { icon: 'keyboard_return', title: 'Type and press Enter', text: 'Common names fill in by themselves', run: onType },
          { icon: 'content_paste', title: 'Paste a list', text: 'From Excel, billing software or WhatsApp', run: onPaste },
          { icon: 'inventory_2', title: 'Start with 40 common ones', text: 'Untick the ones you do not keep', run: onStarter },
        ].map((o) => (
          <button key={o.title} type="button" onClick={o.run} className="btn !justify-start text-left rounded-xl border border-line bg-inset hover:bg-hover p-md !items-start flex-col gap-sm">
            <span className="w-10 h-10 rounded-lg bg-tint text-primary flex items-center justify-center"><Icon name={o.icon} className="text-headline-md" /></span>
            <span>
              <span className="block text-title-md">{o.title}</span>
              <span className="block text-label-sm text-muted">{o.text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Same shape as the real list, so nothing jumps when it arrives
const ListSkeleton = () => (
  <div className="flex flex-col gap-md" aria-busy="true" aria-label="Loading medicines">
    <div className="h-[52px] rounded-full bg-track" />
    <ul className="card divide-y divide-line">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li key={i} className="flex items-center gap-sm px-md py-sm">
          <div className="flex-1 flex flex-col gap-xs">
            <div className="h-4 w-1/2 rounded bg-track" />
            <div className="h-3 w-1/3 rounded bg-track" />
          </div>
          <div className="w-[8.5rem] h-[42px] rounded-full bg-track" />
        </li>
      ))}
    </ul>
  </div>
);
