// The medicine list and the owner's unsaved changes (the "draft").
// Changes stay on this phone (localStorage) until Save, so nothing is lost if the tab closes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { load, save } from '../../lib/storage.js';

const EMPTY = { added: [], changed: {}, removed: [] };
const BATCH = 500; // the backend takes at most 500 of each kind per request
const FIELDS = ['name', 'generic', 'maker', 'status', 'qty'];

const clean = (value) => (typeof value === 'string' ? value.trim() || null : value);
const isEmptyDraft = (d) => !d.added.length && !d.removed.length && !Object.keys(d.changed).length;
let counter = 0;
const newKey = () => `n${Date.now().toString(36)}${(counter += 1)}`;

export function useStock(storeId) {
  const draftKey = `draft:${storeId}`;
  const [server, setServer] = useState(null); // null = loading
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [draft, setDraft] = useState(() => load(draftKey, EMPTY));
  const [saving, setSaving] = useState(false);

  const byId = useMemo(() => new Map((server || []).map((m) => [m.id, m])), [server]);
  const byIdRef = useRef(byId);
  byIdRef.current = byId;

  useEffect(() => { save(draftKey, isEmptyDraft(draft) ? undefined : draft); }, [draft, draftKey]);

  const reload = useCallback(async () => {
    setLoadError('');
    try {
      const data = await api('/stock');
      setServer(data.medicines);
      setUpdatedAt(data.updatedAt);
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  // a medicine deleted on another phone may still be in an old draft
  useEffect(() => {
    if (!server) return;
    setDraft((old) => {
      const changed = Object.fromEntries(Object.entries(old.changed).filter(([id]) => byId.has(Number(id))));
      const removed = old.removed.filter((id) => byId.has(id));
      if (removed.length === old.removed.length && Object.keys(changed).length === Object.keys(old.changed).length) return old;
      return { ...old, changed, removed };
    });
  }, [server, byId]);

  // ---------- the list the owner sees: new ones on top, then the saved list A to Z ----------

  // untouched rows keep the same object, so React skips redrawing them
  const plain = useRef(new WeakMap());
  const items = useMemo(() => {
    if (!server) return [];
    const removed = new Set(draft.removed);
    const added = draft.added.map((m) => ({ ...m, state: 'new' })).reverse();
    const saved = server.map((m) => {
      const change = draft.changed[m.id];
      if (!change && !removed.has(m.id)) {
        if (!plain.current.has(m)) plain.current.set(m, { ...m, key: String(m.id), state: null });
        return plain.current.get(m);
      }
      return { ...m, ...change, key: String(m.id), state: removed.has(m.id) ? 'removed' : 'changed' };
    });
    return added.concat(saved);
  }, [server, draft]);

  const unsaved = draft.added.length + draft.removed.length
    + Object.keys(draft.changed).filter((id) => !draft.removed.includes(Number(id))).length;

  // ---------- changes ----------

  // Keeps only the fields that really differ from the saved medicine
  const patchSaved = (old, id, patch) => {
    const original = byIdRef.current.get(id);
    const merged = { ...old.changed[id], ...patch };
    for (const key of Object.keys(merged)) {
      if (clean(merged[key]) === clean(original[key])) delete merged[key];
    }
    const changed = { ...old.changed };
    if (Object.keys(merged).length) changed[id] = merged;
    else delete changed[id];
    return { ...old, changed };
  };

  const update = useCallback((key, patch) => {
    setDraft((old) => {
      if (key.startsWith('n')) {
        return { ...old, added: old.added.map((m) => (m.key === key ? { ...m, ...patch } : m)) };
      }
      return patchSaved(old, Number(key), patch);
    });
  }, []);

  const setStatus = useCallback((key, status) => update(key, { status }), [update]);

  const setStatusMany = useCallback((keys, status) => {
    setDraft((old) => keys.reduce((d, key) => (key.startsWith('n')
      ? { ...d, added: d.added.map((m) => (m.key === key ? { ...m, status } : m)) }
      : patchSaved(d, Number(key), { status })), old));
  }, []);

  const removeMany = useCallback((keys) => {
    setDraft((old) => {
      const drop = new Set(keys);
      const ids = keys.filter((k) => !k.startsWith('n')).map(Number).filter((id) => !old.removed.includes(id));
      return { ...old, added: old.added.filter((m) => !drop.has(m.key)), removed: old.removed.concat(ids) };
    });
  }, []);

  const restore = useCallback((key) => {
    setDraft((old) => ({ ...old, removed: old.removed.filter((id) => id !== Number(key)) }));
  }, []);

  // Adds new medicines. Names already in the list are skipped (any case);
  // a name that is waiting to be removed is simply kept instead.
  const add = useCallback((list, status = 'in') => {
    const taken = new Map(items.filter((m) => m.state !== 'removed').map((m) => [m.name.toLowerCase(), m]));
    const removedByName = new Map(items.filter((m) => m.state === 'removed').map((m) => [m.name.toLowerCase(), m]));
    const fresh = [];
    const skipped = [];
    const restoreIds = [];
    for (const m of list) {
      const name = m.name.trim().replace(/\s+/g, ' ');
      const lower = name.toLowerCase();
      if (name.length < 2) continue;
      if (taken.has(lower)) { skipped.push(name); continue; }
      if (removedByName.has(lower)) { restoreIds.push(removedByName.get(lower).id); taken.set(lower, true); continue; }
      const medicine = { key: newKey(), name, generic: clean(m.generic) ?? null, maker: clean(m.maker) ?? null, status: m.status || status, qty: 0 };
      fresh.push(medicine);
      taken.set(lower, medicine);
    }
    if (fresh.length || restoreIds.length) {
      setDraft((old) => ({ ...old, added: old.added.concat(fresh), removed: old.removed.filter((id) => !restoreIds.includes(id)) }));
    }
    return { added: fresh, restored: restoreIds.length, skipped };
  }, [items]);

  const replaceDraft = useCallback((next) => setDraft(next), []);

  // ---------- save: in batches of 500, each batch is taken out of the draft once saved ----------

  const saveAll = useCallback(async () => {
    setSaving(true);
    let result = null;
    let rest = draft;
    try {
      while (!isEmptyDraft(rest)) {
        const removed = rest.removed.slice(0, BATCH);
        const changedIds = Object.keys(rest.changed).map(Number).filter((id) => !rest.removed.includes(id)).slice(0, BATCH);
        const updated = changedIds.map((id) => {
          const full = { ...byIdRef.current.get(id), ...rest.changed[id] };
          return { id, ...Object.fromEntries(FIELDS.map((f) => [f, f === 'qty' ? Number(full.qty) || 0 : full[f] ?? null])) };
        });
        const added = rest.added.slice(0, BATCH).map((m) => Object.fromEntries(FIELDS.map((f) => [f, f === 'qty' ? Number(m.qty) || 0 : m[f] ?? null])));

        result = await api('/stock/changes', { method: 'POST', body: { added, updated, removed } });

        // changed ids that were also removed are dropped with the removal
        const doneIds = new Set([...changedIds, ...removed]);
        rest = {
          added: rest.added.slice(added.length),
          changed: Object.fromEntries(Object.entries(rest.changed).filter(([id]) => !doneIds.has(Number(id)))),
          removed: rest.removed.slice(removed.length),
        };
        setServer(result.medicines);
        setUpdatedAt(result.updatedAt);
        setDraft(rest);
      }
      return result;
    } finally {
      setSaving(false);
    }
  }, [draft]);

  const confirm = useCallback(async () => {
    const result = await api('/stock/confirm', { method: 'POST' });
    setUpdatedAt(result.updatedAt);
    return result;
  }, []);

  return {
    loading: server === null && !loadError, loadError, reload, items, draft, unsaved, saving, updatedAt,
    setStatus, setStatusMany, update, removeMany, restore, add, replaceDraft, saveAll, confirm,
  };
}
