import { memo } from 'react';
import { Icon } from '../../ui.jsx';

export const STATUS = [
  { id: 'in', short: 'In', long: 'In stock' },
  { id: 'low', short: 'Low', long: 'Low stock' },
  { id: 'out', short: 'Out', long: 'Out of stock' },
];

// In / Low / Out in one tap. A radio group for screen readers, arrow keys move between them.
export function StatusSwitch({ value, onChange, label }) {
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = STATUS.findIndex((s) => s.id === value);
    const next = STATUS[(i + step + STATUS.length) % STATUS.length];
    onChange(next.id);
    e.currentTarget.parentElement.querySelector(`[data-s="${next.id}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="seg">
      {STATUS.map((s) => (
        <button key={s.id} type="button" role="radio" data-s={s.id} aria-checked={value === s.id} aria-label={s.long}
          tabIndex={value === s.id ? 0 : -1} onClick={() => onChange(s.id)} onKeyDown={onKeyDown}>
          {s.short}
        </button>
      ))}
    </div>
  );
}

function Row({ item, selecting, selected, onStatus, onEdit, onRestore, onToggle, flash }) {
  const removed = item.state === 'removed';
  const sub = [item.generic, item.maker].filter(Boolean).join(' · ');

  return (
    <li id={`row-${item.key}`}
      className={`defer-row relative flex items-center gap-sm pl-md pr-xs py-sm ${flash ? 'flash' : ''} ${selecting ? 'cursor-pointer hover:bg-inset' : ''} ${selected ? 'bg-tint/40' : ''}`}
      onClick={selecting ? () => onToggle(item.key) : undefined}>
      {/* unsaved rows get a teal edge, so they are easy to spot while scrolling */}
      {item.state && <span aria-hidden="true" className={`absolute left-0 top-2 bottom-2 w-1 rounded-r ${removed ? 'bg-danger' : 'bg-primary'}`} />}

      {selecting && (
        <Icon name={selected ? 'check_box' : 'check_box_outline_blank'} className={`text-headline-md shrink-0 ${selected ? 'text-primary' : 'text-muted'}`} />
      )}

      <div className={`min-w-0 flex-1 ${removed ? 'opacity-60' : ''}`}>
        {/* the name is what the owner scans for, so it may take two lines */}
        <p className={`text-title-md leading-5 line-clamp-2 break-words ${removed ? 'line-through' : ''}`}>{item.name}</p>
        {(removed || sub || item.state === 'new') && (
          <p className="text-label-sm text-muted flex items-center gap-xs min-w-0 mt-0.5">
            {item.state === 'new' && <span className="shrink-0 rounded-full bg-tint text-on-tint px-1.5 leading-4">New</span>}
            <span className="truncate">{removed ? 'Will be removed when you save' : sub}</span>
          </p>
        )}
      </div>

      {removed && (
        <button type="button" onClick={() => onRestore(item.key)} className="btn-quiet pill !min-h-9 !py-1 text-label-sm">
          <Icon name="undo" className="text-title-md" />Keep
        </button>
      )}
      {!removed && !selecting && (
        <>
          <StatusSwitch value={item.status} onChange={(s) => onStatus(item.key, s)} label={`Stock of ${item.name}`} />
          <button type="button" onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`} className="icon-btn !w-10">
            <Icon name="more_horiz" className="text-headline-md" />
          </button>
        </>
      )}
    </li>
  );
}

export default memo(Row);
