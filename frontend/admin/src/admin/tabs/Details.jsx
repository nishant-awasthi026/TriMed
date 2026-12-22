import { useEffect, useMemo, useRef, useState } from 'react';
import { api, splitError } from '../lib/api.js';
import { Field, Icon, Spinner, useToast } from '../ui.jsx';

// Monday first on screen; the data is Sunday first (index 0), like the website
const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];

const pair = () => ({ en: '', hi: '' });
const emptyForm = (signup) => ({
  name: { en: signup?.name || '', hi: '' },
  licenceNo: '',
  licenceHolder: pair(),
  address: pair(),
  area: pair(),
  landmark: pair(),
  city: '',
  pincode: '',
  pharmacist: { name: pair(), regNo: '' },
  phone: signup?.phone || '',
  whatsapp: signup?.phone || '',
  email: '',
  mapUrl: '',
  rating: { score: '', reviews: '' },
  hours: Array.from({ length: 7 }, () => ['09:00', '21:00']),
  emergencyUntil: '',
});

// saved details (nulls) -> form (empty strings)
function toForm(d) {
  return {
    ...d,
    landmark: d.landmark || pair(),
    whatsapp: d.whatsapp || '',
    email: d.email || '',
    mapUrl: d.mapUrl || '',
    rating: d.rating ? { score: String(d.rating.score), reviews: String(d.rating.reviews) } : { score: '', reviews: '' },
    emergencyUntil: d.emergencyUntil || '',
  };
}

// form -> what the backend expects. An empty Hindi box uses the English text.
function toPayload(f) {
  const both = (v) => ({ en: v.en.trim(), hi: v.hi.trim() || v.en.trim() });
  return {
    name: both(f.name),
    licenceNo: f.licenceNo.trim(),
    licenceHolder: both(f.licenceHolder),
    address: both(f.address),
    area: both(f.area),
    landmark: f.landmark.en.trim() ? both(f.landmark) : null,
    city: f.city.trim(),
    pincode: f.pincode.trim(),
    pharmacist: { name: both(f.pharmacist.name), regNo: f.pharmacist.regNo.trim() },
    phone: f.phone,
    whatsapp: f.whatsapp || null,
    email: f.email.trim() || null,
    mapUrl: f.mapUrl.trim() || null,
    rating: f.rating.score ? { score: Number(f.rating.score), reviews: Math.floor(Number(f.rating.reviews) || 0) } : null,
    hours: f.hours,
    emergencyUntil: f.emergencyUntil || null,
  };
}

const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
const setIn = (obj, [key, ...rest], value) => (Array.isArray(obj)
  ? obj.map((v, i) => (String(i) === key ? (rest.length ? setIn(v, rest, value) : value) : v))
  : { ...obj, [key]: rest.length ? setIn(obj[key], rest, value) : value });

// Same rules as the backend, checked here first so mistakes show next to the box at once
function check(f) {
  const e = {};
  const need = (path, min, message) => { if (get(f, path).trim().length < min) e[path] = message; };
  const hindi = (path, min) => { const v = get(f, path).trim(); if (v && v.length < min) e[path] = `At least ${min} letters, or leave it empty`; };
  need('name.en', 2, 'Type the shop name');
  hindi('name.hi', 2);
  need('licenceNo', 3, 'Type the drug licence number');
  need('licenceHolder.en', 2, 'Type the licence holder name');
  hindi('licenceHolder.hi', 2);
  need('address.en', 10, 'Type the full address, with area and city');
  hindi('address.hi', 10);
  need('area.en', 2, 'Type the area, like Hazratganj, Lucknow');
  hindi('area.hi', 2);
  if (f.landmark.en.trim() && f.landmark.en.trim().length < 2) e['landmark.en'] = 'At least 2 letters, or leave it empty';
  need('city', 2, 'Type the city');
  if (!/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Type the 6 digit pincode';
  need('pharmacist.name.en', 2, 'Type the pharmacist name');
  hindi('pharmacist.name.hi', 2);
  need('pharmacist.regNo', 3, 'Type the registration number');
  if (!/^\d{10}$/.test(f.phone)) e.phone = 'Type a 10 digit number, without +91';
  if (f.whatsapp && !/^[6-9]\d{9}$/.test(f.whatsapp)) e.whatsapp = 'Type a 10 digit mobile number, or leave it empty';
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'This email does not look right';
  if (f.mapUrl.trim() && !/^https:\/\/\S+$/.test(f.mapUrl.trim())) e.mapUrl = 'Paste the full link, starting with https://';
  if (f.rating.score && !(Number(f.rating.score) >= 1 && Number(f.rating.score) <= 5)) e['rating.score'] = 'A number from 1 to 5, like 4.6';
  f.hours.forEach((slot, i) => { if (slot && !(slot[0] < slot[1])) e[`hours.${i}`] = 'Closing time must be after opening time'; });
  return e;
}

// what must be filled before the website can go live, in screen order
const PARTS = [
  { id: 'shop', label: 'Shop and licence', paths: ['name.en', 'licenceNo', 'licenceHolder.en'] },
  { id: 'address', label: 'Address', paths: ['address.en', 'area.en', 'city', 'pincode'] },
  { id: 'pharmacist', label: 'Pharmacist', paths: ['pharmacist.name.en', 'pharmacist.regNo'] },
  { id: 'contact', label: 'Contact', paths: ['phone'] },
];

export default function Details({ account, refresh }) {
  const say = useToast();
  const [state, setState] = useState(null); // { form, saved, photos }
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    api('/details')
      .then((data) => {
        const form = data.details ? toForm(data.details) : emptyForm(account.signup);
        setState({ form, saved: data.details ? JSON.stringify(form) : null, photos: data.photos });
      })
      .catch((err) => setLoadError(err.message));
  }, [account.signup]);

  const allErrors = useMemo(() => (state ? check(state.form) : {}), [state]);

  if (loadError) return <div className="card p-lg text-center text-body-md text-muted">{loadError}</div>;
  if (!state) return <div className="py-xl flex justify-center text-primary"><Spinner className="text-headline-lg" /></div>;

  const { form } = state;
  const submitted = state.saved !== null;
  const dirty = !submitted || JSON.stringify(form) !== state.saved;
  const done = PARTS.filter((p) => p.paths.every((path) => !allErrors[path])).length;

  const setValue = (path, value) => {
    setState((s) => ({ ...s, form: setIn(s.form, path.split('.'), value) }));
    if (errors[path]) setErrors((old) => ({ ...old, [path]: undefined }));
  };

  const focusFirst = (found) => {
    const first = [...formRef.current.querySelectorAll('[data-path]')].find((el) => found[el.dataset.path]);
    if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length) {
      // a mistake in the folded part opens it, so the red box can be seen
      if (Object.keys(found).some((k) => /^(landmark|mapUrl|email|rating)/.test(k))) formRef.current.querySelector('details').open = true;
      focusFirst(found);
      say(`Please fix ${Object.keys(found).length === 1 ? 'the box' : `${Object.keys(found).length} boxes`} marked in red`, { tone: 'error' });
      return;
    }
    setBusy(true);
    try {
      const result = await api('/details', { method: 'POST', body: toPayload(form) });
      setState((s) => ({ ...s, saved: JSON.stringify(s.form) }));
      await refresh().catch(() => {});
      if (!result.published) say('Saved. The website will update when you tap Try again at the top.');
      else say(submitted ? 'Updated. Your website shows it within a minute.' : 'Submitted. Your website is live!');
    } catch (err) {
      const { path, message } = splitError(err.message);
      if (path) {
        setErrors({ [path]: message });
        setTimeout(() => focusFirst({ [path]: true }));
      }
      say(err.message, { tone: 'error' });
    }
    setBusy(false);
  };

  const bind = (path) => ({
    'data-path': path,
    value: get(form, path),
    onChange: (e) => setValue(path, e.target.value),
    'aria-invalid': errors[path] ? 'true' : undefined,
  });
  const p = { errors, bind };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-md">
      <div className="flex items-center gap-sm px-xs">
        <span className={`chip ${done === PARTS.length ? 'bg-success-c text-on-success-c' : 'bg-tint text-on-tint'}`}>
          <Icon name={done === PARTS.length ? 'check_circle' : 'checklist'} className="text-body-md" />
          <span className="tabular-nums">{done} of {PARTS.length}</span> parts done
        </span>
        <p className="text-label-sm text-muted">
          {submitted ? 'Change anything and press Update.' : 'Your website goes live when you submit.'}
        </p>
      </div>

      <Section title="Shop and licence" sub="Exactly as printed on your drug licence" done={PARTS[0].paths.every((x) => !allErrors[x])}>
        <Both {...p} path="name" label="Shop name" />
        <Text {...p} path="licenceNo" label="Drug licence number" placeholder="UP-LKO-20/21-48291" mono />
        <Both {...p} path="licenceHolder" label="Licence holder name" />
      </Section>

      <Section title="Address" done={PARTS[1].paths.every((x) => !allErrors[x])}>
        <Both {...p} path="address" label="Full address" textarea placeholder="Shop 4, Ground Floor, Main Road, Hazratganj, Lucknow" />
        <Both {...p} path="area" label="Area" hint="Shown under your shop name" placeholder="Hazratganj, Lucknow" />
        <div className="grid grid-cols-2 gap-sm">
          <Text {...p} path="city" label="City" placeholder="Lucknow" />
          <Text {...p} path="pincode" label="Pincode" placeholder="226001" mono inputMode="numeric" maxLength={6} />
        </div>
      </Section>

      <Section title="Pharmacist" sub="The registered pharmacist at your counter" done={PARTS[2].paths.every((x) => !allErrors[x])}>
        <Both {...p} path="pharmacist.name" label="Pharmacist name" placeholder="Amit Mishra, B.Pharm" />
        <Text {...p} path="pharmacist.regNo" label="Registration number" placeholder="UPPC-REG-094812" mono />
        <PhotoPicker kind="pharmacist" label="Pharmacist photo" hint="A clear face photo. Customers trust a real face." url={state.photos.pharmacist}
          onDone={(url) => setState((s) => ({ ...s, photos: { ...s.photos, pharmacist: url } }))} />
      </Section>

      <Section title="Contact" done={PARTS[3].paths.every((x) => !allErrors[x])}>
        <Text {...p} path="phone" label="Shop phone" mono inputMode="numeric" maxLength={10} prefix="+91" placeholder="9876543210"
          clean={(v) => v.replace(/\D/g, '').slice(-10)} />
        <Text {...p} path="whatsapp" label="WhatsApp number" optional mono inputMode="numeric" maxLength={10} prefix="+91" placeholder="9876543210"
          clean={(v) => v.replace(/\D/g, '').slice(-10)}
          action={form.phone && form.whatsapp !== form.phone && /^[6-9]\d{9}$/.test(form.phone)
            ? <button type="button" onClick={() => setValue('whatsapp', form.phone)} className="text-label-sm text-primary hover:underline">Same as shop phone</button>
            : null} />
      </Section>

      <Section title="Opening hours" sub="India time. The website shows Open or Closed by itself.">
        <Hours hours={form.hours} errors={errors} onChange={(hours) => setValue('hours', hours)} />
      </Section>

      <Section title="Shop photo" sub="The front of your shop, so customers find it">
        <PhotoPicker kind="storefront" label="Shop front photo" hint="Take it from across the road, in daylight." url={state.photos.storefront} wide
          onDone={(url) => setState((s) => ({ ...s, photos: { ...s.photos, storefront: url } }))} />
      </Section>

      {/* rarely needed, so folded away */}
      <details className="card group" open={Boolean(form.landmark.en || form.mapUrl || form.email || form.rating.score || form.emergencyUntil)}>
        <summary className="list-none cursor-pointer p-md flex items-center justify-between gap-sm">
          <span>
            <span className="block font-headline text-headline-md">More details</span>
            <span className="block text-label-sm text-muted">Landmark, Google Maps link, email, rating, emergency hours. All optional.</span>
          </span>
          <Icon name="keyboard_arrow_down" className="text-headline-lg text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-md pb-md flex flex-col gap-md">
          <Both {...p} path="landmark" label="Landmark" optional placeholder="Opposite City Hospital Gate 2" />
          <Text {...p} path="mapUrl" label="Google Maps link" optional placeholder="https://maps.app.goo.gl/..." type="url"
            hint="Open your shop in Google Maps, tap Share, copy the link and paste it here." />
          <Text {...p} path="email" label="Email" optional type="email" placeholder="shop@example.com" />
          <div className="grid grid-cols-2 gap-sm">
            <Text {...p} path="rating.score" label="Google rating" optional inputMode="decimal" placeholder="4.6" mono />
            <Text {...p} path="rating.reviews" label="Number of reviews" optional inputMode="numeric" placeholder="120" mono />
          </div>
          <Field label="Open for emergencies until" optional hint="Leave empty if you close at the normal time">
            {(a) => <input {...a} type="time" className="field font-mono max-w-[12rem]" value={form.emergencyUntil} onChange={(e) => setValue('emergencyUntil', e.target.value)} />}
          </Field>
        </div>
      </details>

      <div className="fixed inset-x-0 bottom-0 z-40 px-md pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
        <div className="pointer-events-auto max-w-3xl mx-auto card shadow-xl p-xs pl-md flex items-center gap-sm">
          <p className="flex-1 text-body-md">
            {!submitted ? 'Not on your website yet' : dirty ? 'You have changes' : <span className="inline-flex items-center gap-xs text-success"><Icon name="cloud_done" className="text-title-md" />Saved</span>}
          </p>
          <button type="submit" disabled={busy || !dirty} className="btn-primary pill">
            {busy ? <><Spinner />{submitted ? 'Updating' : 'Submitting'}</> : submitted ? 'Update website' : 'Submit details'}
          </button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, sub, done, children }) {
  return (
    <section className="card p-md flex flex-col gap-md">
      <header className="flex items-start justify-between gap-sm">
        <div>
          <h2 className="font-headline text-headline-md">{title}</h2>
          {sub && <p className="text-label-sm text-muted">{sub}</p>}
        </div>
        {done && <Icon name="check_circle" className="text-headline-md text-success" />}
      </header>
      {children}
    </section>
  );
}

function Text({ path, label, hint, optional, errors, bind, mono, prefix, clean, action, textarea, ...rest }) {
  const props = bind(path);
  const onChange = clean ? (e) => props.onChange({ target: { value: clean(e.target.value) } }) : props.onChange;
  return (
    <Field label={<span className="flex items-center justify-between gap-sm"><span>{label}{optional && <span className="font-normal"> (optional)</span>}</span>{action}</span>}
      hint={hint} error={errors[path]}>
      {(a) => (
        <div className="relative">
          {prefix && <span className="absolute left-md top-1/2 -translate-y-1/2 text-muted font-mono text-mono-md">{prefix}</span>}
          {textarea
            ? <textarea {...a} {...props} {...rest} onChange={onChange} rows={2} className="field" />
            : <input {...a} {...props} {...rest} onChange={onChange} className={`field ${mono ? 'font-mono tabular-nums' : ''} ${prefix ? 'pl-14' : ''}`} />}
        </div>
      )}
    </Field>
  );
}

// English is needed; Hindi is optional and falls back to the English text
function Both({ path, label, hint, optional, placeholder, textarea, errors, bind }) {
  const box = (lang) => {
    const props = bind(`${path}.${lang}`);
    const error = errors[`${path}.${lang}`];
    const common = {
      ...props,
      lang,
      'aria-label': `${label} in ${lang === 'en' ? 'English' : 'Hindi'}`,
      placeholder: lang === 'en' ? placeholder : 'Hindi (optional): empty uses English',
      className: `field pl-12 ${lang === 'hi' ? 'placeholder:text-[0.9rem]' : ''}`,
    };
    return (
      <div>
        <div className="relative">
          <span className={`absolute left-sm ${textarea ? 'top-3' : 'top-1/2 -translate-y-1/2'} w-8 text-center text-label-sm text-muted`} lang={lang}>{lang === 'en' ? 'EN' : 'हिं'}</span>
          {textarea ? <textarea {...common} rows={2} /> : <input {...common} />}
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    );
  };
  return (
    <div>
      <p className="label">{label}{optional && <span className="font-normal"> (optional)</span>}</p>
      <div className="grid sm:grid-cols-2 gap-sm">
        {box('en')}
        {box('hi')}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function Hours({ hours, errors, onChange }) {
  const setDay = (i, slot) => onChange(hours.map((h, j) => (j === i ? slot : h)));
  const monday = hours[1];
  const allSame = hours.every((h) => JSON.stringify(h) === JSON.stringify(monday));
  return (
    <div className="flex flex-col gap-sm">
      <ul className="divide-y divide-line border border-line rounded-lg">
        {DAYS.map(([i, name]) => {
          const slot = hours[i];
          return (
            <li key={i} className="px-sm py-xs">
              {/* phones: day + switch on one line, times on the next; wider screens: one line */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-sm gap-y-xs min-h-[52px] py-xs sm:py-0">
                <span className="flex-1 sm:flex-none sm:w-28 text-title-md">{name}</span>
                <button type="button" role="switch" aria-checked={Boolean(slot)} aria-label={`${name} open`}
                  onClick={() => setDay(i, slot ? null : (monday || ['09:00', '21:00']))}
                  className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${slot ? 'bg-primary' : 'bg-line'}`}>
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${slot ? 'translate-x-5' : ''}`} />
                </button>
                {slot ? (
                  <div className="flex items-center gap-xs basis-full sm:basis-auto sm:flex-1 min-w-0">
                    <input type="time" aria-label={`${name} opens`} value={slot[0]} onChange={(e) => setDay(i, [e.target.value, slot[1]])}
                      className="field !min-h-10 !px-xs font-mono text-mono-md flex-1 min-w-0" />
                    <span className="text-muted">to</span>
                    <input type="time" aria-label={`${name} closes`} value={slot[1]} onChange={(e) => setDay(i, [slot[0], e.target.value])}
                      className="field !min-h-10 !px-xs font-mono text-mono-md flex-1 min-w-0" />
                  </div>
                ) : <span className="text-body-md text-muted sm:flex-1">Closed</span>}
              </div>
              {errors[`hours.${i}`] && <p className="error pb-xs">{errors[`hours.${i}`]}</p>}
            </li>
          );
        })}
      </ul>
      {!allSame && monday && (
        <button type="button" onClick={() => onChange(hours.map(() => monday))} className="btn-quiet pill self-start">
          <Icon name="content_copy" className="text-title-md" />Copy Monday to all days
        </button>
      )}
    </div>
  );
}

function PhotoPicker({ kind, label, hint, url, wide, onDone }) {
  const say = useToast();
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return say('Photo must be under 5 MB', { tone: 'error' });
    setPreview(URL.createObjectURL(file)); // show it at once, upload in the background
    setBusy(true);
    try {
      const form = new FormData();
      form.append('photo', file);
      const result = await api(`/photos/${kind}`, { method: 'POST', form });
      onDone(result.photo);
      say(result.message);
    } catch (err) {
      setPreview(null);
      say(err.message, { tone: 'error' });
    }
    setBusy(false);
  };

  const src = preview || url;
  return (
    <div className="flex items-center gap-md">
      <div className={`relative ${wide ? 'w-32 h-20' : 'w-20 h-20'} rounded-lg bg-tile border border-line overflow-hidden shrink-0 flex items-center justify-center text-muted`}>
        {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : <Icon name={wide ? 'storefront' : 'person'} className="text-display-sm" />}
        {busy && <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white"><Spinner className="text-headline-md" /></div>}
      </div>
      <div className="min-w-0 flex flex-col items-start gap-xs">
        <p className="text-title-md">{label} <span className="text-label-sm text-muted font-normal">(recommended)</span></p>
        <p className="text-label-sm text-muted">{hint}</p>
        <button type="button" onClick={() => fileRef.current.click()} disabled={busy} className="btn-quiet pill !min-h-9 !py-1.5">
          <Icon name="photo_camera" className="text-title-md" />{src ? 'Change photo' : 'Add photo'}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="hidden" />
      </div>
    </div>
  );
}
