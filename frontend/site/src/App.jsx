import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { store } from './data/store.js';
import { translate } from './i18n.js';
import { formatTime, getStatus } from './lib/hours.js';
import { speechText } from './lib/speech.js';
import { canFlow, slideIn } from './lib/motion.js';
import { AppContext, Icon, IconSwap, T, useApp } from './components/ui.jsx';
import Licence from './tabs/Licence.jsx';

const loadStock = () => import('./tabs/Stock.jsx');
const loadContact = () => import('./tabs/Contact.jsx');
const Stock = lazy(loadStock);
const Contact = lazy(loadContact);

const TABS = [
  { id: 'licence', icon: 'verified_user', label: 'tabLicence' },
  { id: 'stock', icon: 'medication', label: 'tabStock', load: loadStock },
  { id: 'contact', icon: 'location_on', label: 'tabContact', load: loadContact },
];

// The open tab lives in the address (#stock), so it can be shared and the Back button works
const subscribeHash = (fn) => {
  addEventListener('hashchange', fn);
  return () => removeEventListener('hashchange', fn);
};
const readHash = () => {
  const id = location.hash.slice(1);
  return TABS.some((x) => x.id === id) ? id : 'licence';
};

const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

export default function App() {
  const tab = useSyncExternalStore(subscribeHash, readHash, () => 'licence');
  const [lang, setLang] = useState('en');
  const [scale, setScale] = useState('md');
  const [dark, setDark] = useState(false);
  const [status, setStatus] = useState(null); // depends on the clock, so it is only known in the browser
  const [toast, setToast] = useState('');
  const toastTimer = useRef(0);
  const scrollTarget = useRef(null);
  const panel = useRef(null);
  const lastTab = useRef(null);

  useEffect(() => {
    if (saved('lang') === 'hi') setLang('hi');
    if (saved('scale')) setScale(saved('scale'));
    if (saved('contrast') === '1') setDark(true);
    const tick = () => setStatus(getStatus(store.hours));
    tick();
    const timer = setInterval(tick, 60000);
    // Stock is the most likely next tap, so fetch its small chunk once the phone is idle
    const whenIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    whenIdle(() => loadStock().catch(() => {}));
    return () => clearInterval(timer);
  }, []);

  const scrollNow = useCallback((smooth) => {
    const target = scrollTarget.current;
    const behavior = smooth === true && canFlow() ? 'smooth' : 'auto';
    scrollTarget.current = null;
    if (target === 'top') window.scrollTo({ top: 0, behavior });
    else if (target) document.getElementById(target)?.scrollIntoView({ behavior });
  }, []);
  useEffect(() => { scrollNow(); }, [tab, scrollNow]);

  const place = TABS.findIndex((x) => x.id === tab);
  (typeof window === 'undefined' ? useEffect : useLayoutEffect)(() => {
    // On the first run, start from the tab in the address so opening a shared link does not slide
    const from = lastTab.current ?? TABS.findIndex((x) => x.id === readHash());
    if (lastTab.current !== null && from !== place) slideIn(panel.current, Math.sign(place - from));
    lastTab.current = lastTab.current === null ? from : place;
  }, [place]);

  const say = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const app = useMemo(() => {
    const t = (key, vars) => translate(lang, key, vars);
    const html = () => document.documentElement;
    return {
      lang, tab, scale, dark, status, t, say,
      setLang: (value) => { setLang(value); save('lang', value); },
      setScale: (value) => { setScale(value); save('scale', value); html().dataset.scale = value; },
      toggleDark: () => {
        save('contrast', dark ? '0' : '1');
        const apply = () => { flushSync(() => setDark(!dark)); html().classList.toggle('dark', !dark); };
        if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply);
        else apply();
      },
      go: (id, target) => {
        scrollTarget.current = target || null;
        if (id === tab) scrollNow(true);
        else location.hash = id;
      },
      copy: async (text) => {
        try {
          await navigator.clipboard.writeText(text);
          say(t('copied', { t: text }));
          return true;
        } catch {
          say(t('copyFailed'));
          return false;
        }
      },
    };
  }, [lang, tab, scale, dark, status, say, scrollNow]);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <AppContext value={app}>
      <div className="min-h-screen flex flex-col">
        <UtilityBar />
        <Header />
        <main className="overflow-x-clip flex-1 max-w-6xl w-full mx-auto p-md md:p-lg flex flex-col gap-md md:gap-lg">
          <Tabs />
          <section ref={panel} role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`}>
            <LoadGuard key={tab}>
              <Suspense fallback={<div className="card min-h-screen" aria-busy="true" />}>
                {tab === 'stock' ? <Stock /> : tab === 'contact' ? <Contact /> : <Licence />}
              </Suspense>
            </LoadGuard>
          </section>
        </main>
        <Footer />
        <div role="status" className="fixed bottom-12 inset-x-md md:left-auto md:right-lg z-50 pointer-events-none">
          {toast && <p className="rise px-md py-sm rounded-lg bg-inverse text-on-inverse text-label-sm text-center break-words">{toast}</p>}
        </div>
      </div>
    </AppContext>
  );
}

// A tab's code can fail to download on a weak network or right after a new version goes live
class LoadGuard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card p-lg flex flex-col items-center gap-md text-center">
        <p className="text-body-md text-muted"><T k="loadFailed" /></p>
        <button type="button" onClick={() => location.reload()} className="btn-primary px-md py-sm rounded-lg text-label-lg"><T k="reload" /></button>
      </div>
    );
  }
}

function ListenButton() {
  const { tab, lang, t, say } = useApp();
  const [speaking, setSpeaking] = useState(false);

  // Changing tab or language stops the old reading
  useEffect(() => () => { window.speechSynthesis?.cancel(); setSpeaking(false); }, [tab, lang]);

  const toggle = async () => {
    const synth = window.speechSynthesis;
    if (!synth) return say(t('noSpeech'));
    synth.cancel();
    if (speaking) return setSpeaking(false);
    setSpeaking(true);
    const failed = () => { setSpeaking(false); say(t('noSpeech')); };
    try {
      const message = new SpeechSynthesisUtterance(await speechText(tab, lang));
      message.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      message.rate = 0.95;
      message.onend = () => setSpeaking(false);
      message.onerror = (e) => { if (!['canceled', 'interrupted'].includes(e.error)) failed(); };
      synth.speak(message);
    } catch {
      failed();
    }
  };

  return (
    <button type="button" onClick={toggle} className="btn tap px-sm py-xs rounded bg-bar-chip text-label-sm hover:opacity-90">
      <IconSwap on={speaking} from="volume_up" to="stop_circle" className="text-body-md" />
      <T k={speaking ? 'stop' : 'listen'} />
    </button>
  );
}

function UtilityBar() {
  const { lang, setLang, scale, setScale, dark, toggleDark, t } = useApp();
  const on = 'bg-bar-active text-on-bar-active';
  const bar = useRef(null);

  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = Math.max(0, scrollY);
      if (Math.abs(y - last) < 6) return; // ignore a shaky finger
      bar.current.toggleAttribute('data-hidden', y > last && y > bar.current.offsetHeight);
      last = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div ref={bar} className="hide-bar sticky top-0 z-40 bg-bar text-on-bar border-b border-bar-chip">
      <div className="max-w-6xl mx-auto px-md md:px-lg py-sm flex items-center justify-between gap-xs">
        <ListenButton />
        <div className="flex items-center gap-xs md:gap-md">
          <div className="inline-flex items-center rounded bg-bar-chip p-xs" role="group" aria-label={t('language')}>
            {[['en', 'EN', 'EN English'], ['hi', 'हिं', 'हिंदी']].map(([id, label, name]) => (
              <button key={id} type="button" lang={id} aria-label={name} aria-pressed={lang === id} onClick={() => setLang(id)}
                className={`btn tap min-w-6 px-xs md:px-sm py-xs rounded-sm text-label-sm ${lang === id ? on : ''}`}>{label}</button>
            ))}
          </div>
          <div className="inline-flex items-center rounded bg-bar-chip px-xs md:px-sm py-xs" role="group" aria-label={t('textSize')}>
            {[['sm', 'A−', 'textSmaller'], ['md', 'A', 'textNormal'], ['lg', 'A+', 'textLarger']].map(([id, label, name]) => (
              <button key={id} type="button" aria-label={`${label} ${t(name)}`} aria-pressed={scale === id} onClick={() => setScale(id)}
                className={`btn tap min-w-6 rounded-sm text-label-sm ${scale === id ? on : ''}`}>{label}</button>
            ))}
          </div>
          <button type="button" onClick={toggleDark} aria-pressed={dark} aria-label={t('contrast')}
            className="btn tap w-8 h-8 md:w-auto md:h-auto md:px-sm md:py-xs rounded border border-bar-line text-label-sm hover:bg-bar-chip">
            <Icon name="contrast" className="text-body-md" />
            <span className="hidden md:inline"><T k="contrast" /></span>
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusChip() {
  const { status, t } = useApp();
  const open = status?.open ?? true;
  const detail = status?.time && t(open ? 'closesAt' : 'opensAt', { t: formatTime(status.time) });
  return (
    <span className={`chip px-sm md:px-md md:py-sm md:text-label-lg ${open ? 'bg-success-c text-on-success-c' : 'bg-error-c text-on-error-c'} ${status ? '' : 'invisible'}`}>
      <span className={`w-2 h-2 rounded-full ${open ? 'bg-success' : 'bg-on-error-c'}`} aria-hidden="true" />
      <span>{t(open ? 'open' : 'closed')}{detail && <span className="hidden md:inline"> · {detail}</span>}</span>
    </span>
  );
}

function Header() {
  const { lang } = useApp();
  return (
    <header className="bg-card border-b border-line">
      <div className="max-w-6xl mx-auto p-md md:p-lg flex items-start md:items-center justify-between gap-sm md:gap-md">
        <div className="flex items-start gap-md">
          <div className="hidden md:flex w-12 h-12 rounded-lg bg-tint text-primary items-center justify-center shrink-0">
            <Icon name="local_pharmacy" className="text-headline-lg" />
          </div>
          <div className="flex flex-col gap-sm md:gap-0">
            <h1 className="font-headline text-display-sm md:text-display-lg text-balance">{store.name[lang]}</h1>
            <p className="text-body-md text-muted flex items-center gap-xs">
              <Icon name="pin_drop" className="text-body-md" />
              {store.area[lang]}
            </p>
          </div>
        </div>
        <StatusChip />
      </div>
    </header>
  );
}

function Tabs() {
  const { tab, go, t } = useApp();
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const index = TABS.findIndex((x) => x.id === tab);
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    go(next);
    document.getElementById(`tab-${next}`).focus();
  };
  return (
    <div role="tablist" aria-label={t('sections')} onKeyDown={onKeyDown} style={{ '--tab': TABS.findIndex((x) => x.id === tab) }}
      className="tabs grid grid-cols-3 gap-xs p-xs bg-track rounded-lg border border-line">
      {TABS.map(({ id, icon, label, load }) => {
        const active = id === tab;
        const warm = load && (() => load().catch(() => {}));
        return (
          <button key={id} role="tab" id={`tab-${id}`} type="button" aria-selected={active} aria-controls="panel" tabIndex={active ? 0 : -1}
            onClick={() => go(id)} onPointerEnter={warm} onFocus={warm}
            className={`btn tap md:gap-sm py-sm px-xs md:px-md rounded text-label-sm md:text-label-lg ${active ? 'text-on-primary' : 'text-muted hover:bg-hover'}`}>
            <Icon name={icon} className="text-body-md md:text-body-lg" />
            <T k={label} />
          </button>
        );
      })}
    </div>
  );
}

function Footer() {
  const { go, t } = useApp();
  const link = 'tap text-label-sm text-primary hover:underline';
  const dot = <span aria-hidden="true" className="text-line">·</span>;
  return (
    <footer className="bg-inset border-t border-line">
      <div className="max-w-6xl mx-auto px-md md:px-lg py-sm flex flex-col md:flex-row md:items-center md:justify-between gap-xs md:gap-md">
        <nav className="flex items-center gap-md" aria-label={t('footerNav')}>
          <a href={`tel:${store.phone.dial}`} className={link}><T k="footerCall" /></a>
          {dot}
          <button type="button" onClick={() => go('contact', 'top')} className={link}><T k="footerLocation" /></button>
          {dot}
          <button type="button" onClick={() => go('licence', 'qr-poster')} className={link}><T k="footerQr" /></button>
        </nav>
        <p className="text-label-sm text-muted"><T k="footerNote" /><span className="hidden md:inline"><T k="footerStock" /></span></p>
      </div>
    </footer>
  );
}
