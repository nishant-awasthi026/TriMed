import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from '../lib/api.js';
import { loadDetails, loadQr } from '../lib/chunks.js';
import { navigate } from '../lib/router.js';
import { Brand, Icon, Spinner, useToast } from '../ui.jsx';
import Medicines from '../tabs/Medicines.jsx';

const Details = lazy(loadDetails);
const QrTab = lazy(loadQr);

// Medicines first: it is why the owner opens this app every week
const TABS = [
  { id: 'medicines', label: 'Medicines', icon: 'medication' },
  { id: 'details', label: 'Shop details', icon: 'storefront', load: loadDetails },
  { id: 'qr', label: 'QR & link', icon: 'qr_code_2', load: loadQr },
];

const subscribeHash = (fn) => {
  addEventListener('hashchange', fn);
  return () => removeEventListener('hashchange', fn);
};

export default function Dashboard({ account, refresh, onLogout }) {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash.slice(1));
  const fallback = account.hasDetails ? 'medicines' : 'details';
  const tab = TABS.some((t) => t.id === hash) ? hash : fallback;
  const index = TABS.findIndex((t) => t.id === tab);

  // the other two tabs are small; fetch them once the phone is idle
  useEffect(() => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2000));
    idle(() => { loadDetails(); loadQr(); });
  }, []);

  const open = (id) => { if (id !== tab) location.hash = id; };

  return (
    <div className="min-h-dvh pb-36">
      <Header account={account} onLogout={onLogout} />
      <PublishBanner account={account} refresh={refresh} />

      {/* not sticky: on the Medicines tab the search box is what stays on top while scrolling */}
      <div>
        <div className="max-w-3xl mx-auto px-md pt-md flex items-center">
          <div role="tablist" aria-label="Sections" style={{ '--tab': index, '--tabs': TABS.length }}
            className="tabs w-full grid grid-cols-3 p-1 rounded-full bg-track">
            {TABS.map((t) => {
              const active = t.id === tab;
              const warm = t.load && (() => t.load());
              return (
                <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => open(t.id)}
                  onPointerEnter={warm} onFocus={warm}
                  className={`btn h-10 rounded-full text-label-lg ${active ? 'text-on-primary' : 'text-muted hover:text-ink'}`}>
                  <Icon name={t.icon} className="text-title-md hidden min-[400px]:block" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-md pt-md">
        <Suspense fallback={<div className="py-xl flex justify-center text-primary"><Spinner className="text-headline-lg" /></div>}>
          {tab === 'medicines' && <Medicines account={account} refresh={refresh} />}
          {tab === 'details' && <Details account={account} refresh={refresh} />}
          {tab === 'qr' && <QrTab account={account} />}
        </Suspense>
      </main>
    </div>
  );
}

function LivePill({ account }) {
  const late = account.needsPublish.details || account.needsPublish.stock;
  if (!account.hasDetails) {
    return <span className="chip bg-warning-c text-on-warning-c"><span className="w-2 h-2 rounded-full bg-on-warning-c" />Not live yet</span>;
  }
  if (late) {
    return <span className="chip bg-error-c text-on-error-c"><span className="w-2 h-2 rounded-full bg-on-error-c" />Not updated</span>;
  }
  return (
    <a href={account.link} target="_blank" rel="noopener noreferrer" className="chip bg-success-c text-on-success-c hover:opacity-90">
      <span className="w-2 h-2 rounded-full bg-success" />Live
    </a>
  );
}

function Header({ account, onLogout }) {
  return (
    <header className="bg-card border-b border-line">
      <div className="max-w-3xl mx-auto px-md h-16 flex items-center gap-sm">
        <Brand small />
        <div className="min-w-0 flex-1 pl-xs">
          <p className="text-title-md truncate">{account.name}</p>
          {/* the id is needed only to log in, so it stays small and grey */}
          <p className="font-mono text-mono-sm text-muted truncate">{account.storeId}</p>
        </div>
        <LivePill account={account} />
        <AccountMenu account={account} onLogout={onLogout} />
      </div>
    </header>
  );
}

function AccountMenu({ account, onLogout }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const say = useToast();

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const copyId = async () => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(account.storeId);
      say(`Shop ID copied: ${account.storeId}`);
    } catch {
      say(`Your shop ID is ${account.storeId}`);
    }
  };

  const logout = async () => {
    setOpen(false);
    await api('/logout', { method: 'POST' }).catch(() => {});
    onLogout();
    navigate('/admin/login', { replace: true });
  };

  const item = 'w-full flex items-center gap-sm px-md py-sm text-body-md text-left hover:bg-hover';
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu" className="icon-btn">
        <Icon name="more_horiz" className="text-headline-md" />
      </button>
      {open && (
        // grows out of the button that opened it
        <div role="menu" className="absolute right-0 top-12 z-40 w-60 card shadow-xl py-xs origin-top-right animate-[menu_160ms_ease-out]">
          <a role="menuitem" href={account.link} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
            <Icon name="open_in_new" className="text-title-md text-muted" />Open my website
          </a>
          <button role="menuitem" type="button" className={item} onClick={copyId}>
            <Icon name="content_copy" className="text-title-md text-muted" />Copy shop ID
          </button>
          <div className="my-xs border-t border-line" />
          <button role="menuitem" type="button" className={`${item} text-danger`} onClick={logout}>
            <Icon name="logout" className="text-title-md" />Log out
          </button>
        </div>
      )}
    </div>
  );
}

// Only shown when the database is saved but the CDN file is not (rare)
function PublishBanner({ account, refresh }) {
  const [busy, setBusy] = useState(false);
  const say = useToast();
  if (!account.needsPublish.details && !account.needsPublish.stock) return null;

  const retry = async () => {
    setBusy(true);
    try {
      await api('/publish', { method: 'POST' });
      await refresh();
      say('Done. Your website shows your latest changes.');
    } catch (err) {
      say(err.message, { tone: 'error' });
    }
    setBusy(false);
  };

  return (
    <div className="bg-error-c text-on-error-c">
      <div className="max-w-3xl mx-auto px-md py-sm flex items-center gap-sm">
        <Icon name="cloud_off" className="text-headline-md shrink-0" />
        <p className="text-body-md flex-1">Your changes are saved, but the website is not showing them yet.</p>
        <button type="button" onClick={retry} disabled={busy} className="btn pill bg-card text-on-error-c shrink-0">
          {busy ? <Spinner /> : <Icon name="refresh" className="text-title-md" />}
          Try again
        </button>
      </div>
    </div>
  );
}
