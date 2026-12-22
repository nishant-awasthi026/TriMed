import { useState } from 'react';
import { api } from '../lib/api.js';
import { loadDashboard, loadWelcome } from '../lib/chunks.js';
import { navigate } from '../lib/router.js';
import { save } from '../lib/storage.js';
import { Field, Icon, PasswordInput, Spinner } from '../ui.jsx';
import AuthLayout from './AuthLayout.jsx';

function check({ shopName, phone, password }) {
  const errors = {};
  if (shopName.trim().length < 2) errors.shopName = 'Type your shop name, as on the licence';
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Type a 10 digit mobile number';
  if (password.length < 8) errors.password = 'Use at least 8 letters or numbers';
  return errors;
}

export default function Signup({ onDone }) {
  const [form, setForm] = useState({ shopName: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    const value = key === 'phone' ? e.target.value.replace(/\D/g, '').slice(-10) : e.target.value;
    setForm({ ...form, [key]: value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`signup-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      const result = await api('/signup', { method: 'POST', body: { ...form, shopName: form.shopName.trim() } });
      save('lastShopId', result.storeId);
      await onDone('/admin/welcome');
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  // the next screens start downloading while the form is filled
  const warm = () => { loadWelcome(); loadDashboard(); };

  return (
    <AuthLayout
      step={{ label: 'Step 1 of 3 · Your account', progress: 33 }}
      title="Make your shop's website"
      sub="Start with three things. You will fill the licence and pharmacist details next."
      footer={<>Already have a shop ID? <a href="/admin/login" onClick={(e) => { e.preventDefault(); navigate('/admin/login'); }} className="text-primary font-medium hover:underline">Log in</a></>}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-md" onFocus={warm}>
        <Field label="Shop name" hint="As printed on your drug licence" error={errors.shopName}>
          {(a) => <input {...a} id={`signup-shopName`} className="field" value={form.shopName} onChange={set('shopName')}
            autoComplete="organization" placeholder="Sharma Medical Store" maxLength={120} />}
        </Field>
        <Field label="Mobile number" hint="For your shop page. We do not send messages." error={errors.phone}>
          {(a) => (
            <div className="relative">
              <span className="absolute left-md top-1/2 -translate-y-1/2 text-muted font-mono text-mono-md">+91</span>
              <input {...a} id="signup-phone" className="field pl-14 font-mono tracking-wide tabular-nums" value={form.phone} onChange={set('phone')}
                inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" maxLength={14} />
            </div>
          )}
        </Field>
        <Field label="Create a password" hint="At least 8 letters or numbers" error={errors.password}>
          {(a) => <PasswordInput {...a} id="signup-password" value={form.password} onChange={set('password')} autoComplete="new-password" maxLength={64} />}
        </Field>

        {problem && <p role="alert" className="rounded-lg bg-danger-c text-danger px-md py-sm text-body-md">{problem}</p>}

        <button type="submit" disabled={busy} className="btn-primary pill-lg w-full mt-xs">
          {busy ? <><Spinner /> Creating your shop</> : <>Create my shop <Icon name="arrow_forward" className="text-headline-md" /></>}
        </button>
        <p className="flex items-start gap-xs text-label-sm text-muted">
          <Icon name="lock" className="text-body-md mt-px" />
          Your password is stored scrambled. Nobody, including us, can read it.
        </p>
      </form>
    </AuthLayout>
  );
}
