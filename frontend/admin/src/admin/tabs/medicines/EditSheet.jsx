import { useState } from 'react';
import { Field, Icon, Sheet } from '../../ui.jsx';
import { StatusSwitch } from './Row.jsx';

// Everything about one medicine. Rarely needed, so it lives behind the row's "..." button.
export default function EditSheet({ item, onClose, onSave, onRemove, nameTaken }) {
  const [form, setForm] = useState(() => ({
    name: item?.name || '',
    generic: item?.generic || '',
    maker: item?.maker || '',
    status: item?.status || 'in',
    qty: item?.qty ? String(item.qty) : '',
  }));
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const name = form.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2) return setError('Type the medicine name');
    if (nameTaken(name, item.key)) return setError(`"${name}" is already in your list`);
    const qty = form.qty === '' ? 0 : Math.max(0, Math.min(100000, Math.floor(Number(form.qty)) || 0));
    onSave(item.key, { name, generic: form.generic.trim() || null, maker: form.maker.trim() || null, status: form.status, qty });
    onClose();
  };

  return (
    <Sheet open={Boolean(item)} onClose={onClose} title="Edit medicine"
      footer={(
        <>
          <button type="button" onClick={() => { onRemove(item.key); onClose(); }} className="btn-danger pill mr-auto">
            <Icon name="delete" className="text-title-md" />Remove
          </button>
          <button type="button" onClick={onClose} className="btn-ghost pill">Cancel</button>
          <button type="submit" form="edit-medicine" className="btn-primary pill">Done</button>
        </>
      )}>
      {item && (
        <form id="edit-medicine" onSubmit={submit} noValidate className="flex flex-col gap-md">
          <Field label="Medicine name" error={error}>
            {(a) => <input {...a} className="field" value={form.name} onChange={(e) => { set('name')(e); setError(''); }} maxLength={120} />}
          </Field>
          <div>
            <p className="label">Stock</p>
            <StatusSwitch value={form.status} onChange={(status) => setForm({ ...form, status })} label="Stock" />
          </div>
          <Field label="Composition" optional hint="Shown to customers under the name, like Paracetamol 650 mg">
            {(a) => <input {...a} className="field" value={form.generic} onChange={set('generic')} maxLength={300} />}
          </Field>
          <Field label="Company" optional>
            {(a) => <input {...a} className="field" value={form.maker} onChange={set('maker')} maxLength={120} />}
          </Field>
          <Field label="Quantity" optional hint="Only you see this. It is never shown on the website.">
            {(a) => <input {...a} className="field font-mono tabular-nums" value={form.qty} onChange={set('qty')} inputMode="numeric" placeholder="0" />}
          </Field>
        </form>
      )}
    </Sheet>
  );
}
