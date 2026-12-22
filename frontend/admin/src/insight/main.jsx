import { createRoot } from 'react-dom/client';
import { useCallback, useEffect, useState } from 'react';
import '../styles.css';
import { Icon, Logo, Spinner } from '../admin/ui.jsx';
import Insight from './Insight.jsx';

// The admin key stays in this tab only (sessionStorage), and is sent as a header.
const KEY = 'insight-key';

async function loadInsights(key) {
  const res = await fetch('/api/insights', { headers: { 'x-admin-key': key } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || 'Could not load'), { status: res.status });
  return body;
}

function Gate({ onOpen, busy, error }) {
  const [key, setKey] = useState('');
  return (
    <main className="min-h-dvh grid place-items-center p-md">
      <form onSubmit={(e) => { e.preventDefault(); if (key) onOpen(key); }} className="card w-full max-w-sm p-lg flex flex-col gap-md rise">
        <Logo className="w-11 h-11" />
        <div>
          <h1 className="font-headline text-headline-lg">Insight</h1>
          <p className="text-body-md text-muted">Platform numbers for the owner. Enter the admin key to open.</p>
        </div>
        <div>
          <label htmlFor="key" className="label">Admin key</label>
          <input id="key" type="password" autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)}
            className="field" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'key-error' : undefined} autoFocus />
          {error && <p id="key-error" className="error">{error}</p>}
        </div>
        <button type="submit" disabled={busy || !key} className="btn-primary pill-lg">
          {busy ? <Spinner /> : <Icon name="lock" className="text-headline-md" />}Open insight
        </button>
      </form>
    </main>
  );
}

function App() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const open = useCallback(async (value) => {
    setBusy(true);
    setError('');
    try {
      const result = await loadInsights(value);
      sessionStorage.setItem(KEY, value);
      setKey(value);
      setData(result);
    } catch (err) {
      if (err.status === 401) {
        sessionStorage.removeItem(KEY);
        setKey('');
        setData(null);
        setError('That key is not right.');
      } else {
        setError(err.status === 429 ? err.message : 'Could not load the numbers. Check that the server is running.');
      }
    }
    setBusy(false);
  }, []);

  // opened again in the same tab: load straight away
  useEffect(() => {
    if (key) open(key);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lock = () => {
    sessionStorage.removeItem(KEY);
    setKey('');
    setData(null);
  };

  if (data) return <Insight data={data} busy={busy} onRefresh={() => open(key)} onLock={lock} />;
  if (key && busy) return <main className="min-h-dvh grid place-items-center text-primary"><Spinner className="text-display-sm" /></main>;
  return <Gate onOpen={open} busy={busy} error={error} />;
}

createRoot(document.getElementById('root')).render(<App />);
