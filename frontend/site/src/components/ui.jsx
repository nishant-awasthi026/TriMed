import { createContext, useContext, useEffect, useState } from 'react';
import icons from '../generated/icons.js';
import { store } from '../data/store.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export const Icon = ({ name, className = '' }) => (
  <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" className={`w-[1em] h-[1em] shrink-0 ${className}`}>
    <path d={icons[name]} />
  </svg>
);

// `from` turns into `to` while `on` is true
export const IconSwap = ({ on, from, to, className = '' }) => (
  <span className={`swap ${className}`} data-on={on || undefined}><Icon name={from} /><Icon name={to} /></span>
);

// Translated text. `short` is a shorter wording for phones.
export function T({ k, short, v }) {
  const { t } = useApp();
  if (!short) return t(k, v);
  return (
    <>
      <span className="md:hidden">{t(short, v)}</span>
      <span className="hidden md:inline">{t(k, v)}</span>
    </>
  );
}

// Sizes the backend makes on upload (photoService.js), so the browser can reserve the space
const PHOTO_SIZES = { pharmacist: [480, 480], storefront: [1376, 768] };
const PHOTO_FALLBACK = { pharmacist: 'support_agent', storefront: 'local_pharmacy' };

export function Img({ name, alt, className, eager }) {
  const src = store.photos?.[name];
  if (!src) {
    // No photo uploaded yet: a calm tile in the same place, so the layout does not change
    return (
      <div role="img" aria-label={alt} className={`${className} bg-tile text-muted flex items-center justify-center`}>
        <Icon name={PHOTO_FALLBACK[name]} className="text-headline-lg" />
      </div>
    );
  }
  const [width, height] = PHOTO_SIZES[name];
  return <img loading={eager ? 'eager' : 'lazy'} decoding="async" width={width} height={height} src={src} alt={alt} className={className} />;
}

export const CardTitle = ({ k, short, sub, subShort, children }) => (
  <header className="flex items-start justify-between gap-sm">
    <div>
      <h2 className="font-headline text-headline-md"><T k={k} short={short} /></h2>
      <p className="text-body-md text-muted"><T k={sub} short={subShort} /></p>
    </div>
    {children}
  </header>
);

export function CopyButton({ text, label, iconOnPhone }) {
  const { copy, t } = useApp();
  const [done, setDone] = useState(0);
  useEffect(() => {
    const timer = done && setTimeout(() => setDone(0), 2000);
    return () => clearTimeout(timer);
  }, [done]);
  return (
    <button type="button" onClick={async () => { if (await copy(text)) setDone(Date.now()); }} aria-label={`${t('copy')}: ${label}`}
      className="btn-quiet tap px-sm py-xs md:px-md md:py-sm rounded text-label-sm shrink-0">
      <IconSwap on={done > 0} from="content_copy" to="check" className={`text-body-md ${iconOnPhone ? '' : 'hidden md:inline-grid'}`} />
      <T k="copy" />
    </button>
  );
}

export const RatingChip = ({ score }) => (
  <span className="chip bg-warning-c text-on-warning-c">
    <Icon name="star" className="text-body-md" />
    <span className="tabular-nums">{score}</span>
  </span>
);
