import { useState } from 'react';
import { api } from '../lib/api.js';
import { loadDashboard } from '../lib/chunks.js';
import { navigate } from '../lib/router.js';
import { load, save } from '../lib/storage.js';
import { Field, Icon, PasswordInput, Spinner } from '../ui.jsx';
import AuthLayout from './AuthLayout.jsx';

export default function Login({ onDone }) {
  // the last shop ID used on this phone, so most logins need only the password
  const [storeId, setStoreId] = useState(() => load('lastShopId', ''));
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const id = storeId.trim().toLowerCase();
    if (!id || !password) {
      setProblem('Type your shop ID and password');
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      await api('/login', { method: 'POST', body: { storeId: id, password } });
      save('lastShopId', id);
      await onDone('/admin');
    } catch (err) {
      setProblem(err.status === 401 ? 'Wrong shop ID or password. Check and try again.' : err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Log in to your shop"
      sub="Update your medicine stock and shop details."
      footer={<>New here? <a href="/admin/signup" onClick={(e) => { e.preventDefault(); navigate('/admin/signup'); }} className="text-primary font-medium hover:underline">Make your shop's website</a></>}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-md">
        <Field label="Shop ID" hint="You got it when you signed up, like sharmamedical482">
          {(a) => <input {...a} className="field font-mono tabular-nums" value={storeId} onChange={(e) => setStoreId(e.target.value)}
            autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" placeholder="sharmamedical482" autoFocus={!storeId} />}
        </Field>
        <Field label="Password">
          {/* the dashboard downloads while the password is typed, so it opens at once after login */}
          {(a) => <PasswordInput {...a} value={password} onChange={(e) => setPassword(e.target.value)} onFocus={() => loadDashboard()}
            autoComplete="current-password" autoFocus={Boolean(storeId)} />}
        </Field>

        {problem && <p role="alert" className="rounded-lg bg-danger-c text-danger px-md py-sm text-body-md">{problem}</p>}

        <button type="submit" disabled={busy} className="btn-primary pill-lg w-full mt-xs">
          {busy ? <><Spinner /> Logging in</> : <>Log in <Icon name="arrow_forward" className="text-headline-md" /></>}
        </button>
      </form>
    </AuthLayout>
  );
}
