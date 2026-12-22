import { useEffect, useState } from 'react';
import { loadCatalog } from '../../lib/chunks.js';
import { Icon, Sheet, Spinner } from '../../ui.jsx';

// A head start for a new shop: common medicines, all ticked. Untick what you do not keep.
export default function StarterSheet({ open, onClose, onAdd, existing }) {
  const [list, setList] = useState(null);
  const [picked, setPicked] = useState(new Set());

  useEffect(() => {
    if (!open) return;
    loadCatalog().then(({ catalog }) => {
      const common = catalog.filter((m) => m.common && !existing.has(m.key));
      setList(common);
      setPicked(new Set(common.map((m) => m.key)));
    });
  }, [open, existing]);

  const toggle = (key) => {
    const next = new Set(picked);
    if (!next.delete(key)) next.add(key);
    setPicked(next);
  };
  const all = list && picked.size === list.length;

  return (
    <Sheet open={open} onClose={onClose} title="Common medicines" wide
      footer={(
        <>
          <button type="button" onClick={() => setPicked(all ? new Set() : new Set(list.map((m) => m.key)))} className="btn-ghost pill mr-auto">
            {all ? 'Untick all' : 'Tick all'}
          </button>
          <button type="button" disabled={!picked.size} className="btn-primary pill"
            onClick={() => { onAdd(list.filter((m) => picked.has(m.key)), 'in'); onClose(); }}>
            <Icon name="playlist_add" className="text-title-md" />
            Add {picked.size} medicines
          </button>
        </>
      )}>
      <p className="text-body-md text-muted">All are ticked. Untick the ones your shop does not keep. You can change stock and details later.</p>
      {!list ? (
        <div className="py-lg flex justify-center text-primary"><Spinner className="text-headline-lg" /></div>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((m) => (
            <li key={m.key}>
              <label className="flex items-center gap-sm px-md py-sm cursor-pointer hover:bg-inset">
                <input type="checkbox" checked={picked.has(m.key)} onChange={() => toggle(m.key)}
                  className="w-5 h-5 rounded text-primary border-line focus:ring-primary" />
                <span className="min-w-0">
                  <span className="block text-title-md truncate">{m.name}</span>
                  <span className="block text-label-sm text-muted truncate">{m.generic} · {m.maker}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
