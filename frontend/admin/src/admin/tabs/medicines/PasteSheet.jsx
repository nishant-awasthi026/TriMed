import { useEffect, useMemo, useState } from 'react';
import { loadCatalog } from '../../lib/chunks.js';
import { Icon, Sheet } from '../../ui.jsx';
import { StatusSwitch } from './Row.jsx';

const STATUS_WORDS = { in: 'in', 'in stock': 'in', available: 'in', low: 'low', 'low stock': 'low', out: 'out', 'out of stock': 'out', na: 'out' };

// One medicine per line. Columns (tab from Excel, or comma / |): name, composition, company, status.
export function parseList(text, findExact) {
  const seen = new Set();
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split(/\t|\s*\|\s*|\s*,\s*(?![^()]*\))/).map((c) => c.trim());
    // "1. Dolo 650" or "- Dolo 650" from WhatsApp lists
    const name = (cols[0] || '').replace(/^(\d+[.)]\s*|[-*\u2022]\s*)/, '').replace(/\s+/g, ' ').trim();
    if (name.length < 2 || /^(name|medicine|brand)$/i.test(name)) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const known = findExact?.(name);
    const statusWord = cols.slice(1).map((c) => STATUS_WORDS[c.toLowerCase()]).find(Boolean);
    const rest = cols.slice(1).filter((c) => c && !STATUS_WORDS[c.toLowerCase()]);
    rows.push({ name, generic: rest[0] || known?.generic || null, maker: rest[1] || known?.maker || null, status: statusWord });
  }
  return rows;
}

export default function PasteSheet({ open, onClose, onAdd, existing }) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('in');
  const [catalog, setCatalog] = useState(null);

  useEffect(() => { if (open) loadCatalog().then(setCatalog).catch(() => {}); }, [open]);
  useEffect(() => { if (!open) setText(''); }, [open]);

  const rows = useMemo(() => parseList(text, catalog?.findExact), [text, catalog]);
  const fresh = rows.filter((r) => !existing.has(r.name.toLowerCase()));
  const dupes = rows.length - fresh.length;

  return (
    <Sheet open={open} onClose={onClose} title="Paste a list" wide
      footer={(
        <>
          <button type="button" onClick={onClose} className="btn-ghost pill mr-auto">Cancel</button>
          <button type="button" disabled={!fresh.length} onClick={() => { onAdd(fresh, status); onClose(); }} className="btn-primary pill">
            <Icon name="playlist_add" className="text-title-md" />
            {fresh.length ? `Add ${fresh.length} ${fresh.length === 1 ? 'medicine' : 'medicines'}` : 'Add medicines'}
          </button>
        </>
      )}>
      <p className="text-body-md text-muted">
        Copy from Excel, your billing software or a WhatsApp message. One medicine per line.
        You can add the composition and company after a comma.
      </p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} autoFocus spellCheck="false"
        aria-label="Medicine list" className="field font-mono text-mono-md !leading-6"
        placeholder={'Dolo 650 Tablet\nPan 40 Tablet, Pantoprazole 40 mg, Alkem\nAzithral 500 Tablet\n...'} />
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div>
          <p className="label !mb-1">Mark them as</p>
          <StatusSwitch value={status} onChange={setStatus} label="Mark pasted medicines as" />
        </div>
        {rows.length > 0 && (
          <p className="text-body-md tabular-nums text-right">
            <strong>{fresh.length}</strong> new
            {dupes > 0 && <span className="text-muted"> · {dupes} already in your list</span>}
          </p>
        )}
      </div>
      {fresh.length > 0 && (
        <ul className="flex flex-wrap gap-xs" aria-label="Preview">
          {fresh.slice(0, 12).map((r) => <li key={r.name} className="chip bg-inset text-ink">{r.name}</li>)}
          {fresh.length > 12 && <li className="chip text-muted">and {fresh.length - 12} more</li>}
        </ul>
      )}
    </Sheet>
  );
}
