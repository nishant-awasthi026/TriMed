import { useState } from 'react';
import { store } from '../data/store.js';
import { CardTitle, CopyButton, Icon, Img, RatingChip, T, useApp } from '../components/ui.jsx';
import { reveal } from '../lib/motion.js';

export default function Licence() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-md md:gap-lg items-stretch">
      <LicenceCard />
      <PharmacistCard />
      <StorefrontCard />
      <QrCard />
    </div>
  );
}

const ActiveChip = ({ small }) => (
  <span className="chip bg-success-c text-on-success-c">
    <Icon name="verified" className={small ? 'text-label-sm' : 'text-body-md'} />
    <T k="active" />
  </span>
);

function LicenceCard() {
  const { lang, t } = useApp();
  const label = 'text-label-sm text-muted';
  return (
    <article ref={reveal} className="card p-md md:p-lg flex flex-col gap-md">
      <CardTitle k="licenceHeading" sub="licenceSub"><ActiveChip /></CardTitle>
      <div className="flex flex-col gap-md">
        <div className="inset-row">
          <div>
            <p className={label}><T k="licenceNo" /></p>
            <p className="font-mono text-mono-md leading-6 md:leading-5 tabular-nums">{store.licenceNo}</p>
          </div>
          <CopyButton text={store.licenceNo} label={t('licenceNo')} />
        </div>
        <div className="md:grid md:grid-cols-2 md:gap-md">
          <div className="hidden md:block">
            <p className={label}><T k="pharmacyName" /></p>
            <p className="text-title-md">{store.name[lang]}</p>
          </div>
          <div className="flex flex-wrap gap-x-xs md:block">
            <p className={label}><T k="holder" short="holderShort" /></p>
            <p className="text-label-sm md:text-title-md">{store.licenceHolder[lang]}</p>
          </div>
        </div>
        <div className="-mt-3 md:mt-0">
          <p className={`sr-only md:not-sr-only ${label}`}><T k="premises" /></p>
          <div className="flex items-start justify-between gap-sm md:gap-md md:mt-xs text-body-md">
            <span className="text-pretty">{store.address[lang]}</span>
            {store.mapUrl && (
              <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={t('mapLabel')}
                className="btn tap px-sm py-xs rounded-lg border border-line bg-inset text-label-sm shrink-0 hover:bg-hover">
                <MapPin />
                <T k="map" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

const MapPin = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path fill="#1A73E8" d="M12 2C8.13 2 5 5.13 5 9c0 1.74.5 3.37 1.41 4.84l5.15 7.45c.21.3.67.3.88 0l5.15-7.45C18.5 12.37 19 10.74 19 9c0-3.87-3.13-7-7-7z" />
    <path fill="#EA4335" d="M12 2C9.5 2 7.3 3.31 6.06 5.29L12 10.2l5.94-4.91C16.7 3.31 14.5 2 12 2z" />
    <path fill="#FBBC04" d="M6.06 5.29C5.39 6.37 5 7.64 5 9c0 1.74.5 3.37 1.41 4.84L12 10.2 6.06 5.29z" />
    <path fill="#34A853" d="M12 10.2l-5.59 3.64 5.15 7.45c.21.3.67.3.88 0l5.15-7.45L12 10.2z" />
    <circle cx="12" cy="9" r="2.7" fill="#FFFFFF" />
  </svg>
);

function PharmacistCard() {
  const { lang, t } = useApp();
  const { name, regNo } = store.pharmacist;
  return (
    <article ref={reveal} className="card p-md md:p-lg flex flex-col gap-md">
      <div>
        <h2 className="font-headline text-headline-md"><T k="pharmacistHeading" short="pharmacistHeadingShort" /></h2>
        <p className="hidden md:block text-body-md text-muted"><T k="council" /></p>
      </div>
      <div className="flex items-center gap-md">
        <Img name="pharmacist" eager alt={t('pharmacistPhoto', { t: name[lang] })} sizes="(min-width: 768px) 80px, 64px"
          className="w-16 h-16 md:w-20 md:h-20 rounded-lg md:rounded-xl object-cover border border-line shrink-0" />
        <div>
          <h3 className="text-title-md">{name[lang]}</h3>
          <p className="text-body-md text-muted"><T k="pharmacistRole" short="council" /></p>
        </div>
      </div>
      <div className="inset-row">
        <div>
          <p className="text-label-sm text-muted"><T k="regNo" short="regNoShort" /></p>
          <p className="font-mono text-mono-md leading-6 tabular-nums">{regNo}</p>
        </div>
        <CopyButton text={regNo} label={t('regNo')} />
      </div>
      <p className="text-body-md text-muted text-pretty"><T k="scheduleNote" /></p>
    </article>
  );
}

function StorefrontCard() {
  const { lang, t } = useApp();
  const { rating } = store;
  return (
    <article ref={reveal} className="card overflow-hidden flex flex-col">
      <Img name="storefront" alt={t('storefrontPhoto', { t: store.name[lang] })}
        sizes="(min-width: 1152px) 540px, (min-width: 768px) calc(50vw - 36px), calc(100vw - 34px)"
        className="w-full h-44 md:h-56 object-cover border-b border-line" />
      <div className="p-md md:p-lg flex flex-col gap-sm md:gap-md flex-1 justify-between">
        <div className="flex items-start justify-between gap-sm">
          <div>
            <h2 className="font-headline text-headline-md"><T k="storefrontHeading" short="storefrontHeadingShort" /></h2>
            {store.landmark && <p className="text-body-md text-muted">{store.landmark[lang]}</p>}
          </div>
          {rating && <RatingChip score={rating.score} />}
        </div>
        {store.mapUrl && <div className="inset-row">
          <div className="flex items-center gap-sm">
            <Icon name="map" className="hidden md:block text-headline-md text-primary" />
            <div>
              <p className="text-title-md"><T k="rateHeading" /></p>
              {rating && <p className="text-label-sm text-muted tabular-nums"><T k="reviews" v={{ s: rating.score, n: rating.reviews }} /></p>}
            </div>
          </div>
          <a href={store.mapUrl} target="_blank" rel="noopener noreferrer"
            className="btn-primary tap px-sm py-xs md:px-md md:py-sm rounded text-label-sm shrink-0">
            <Icon name="star" className="text-body-md" />
            <T k="rateUs" />
          </a>
        </div>}
      </div>
    </article>
  );
}

function QrCard() {
  const { lang, t, say } = useApp();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const { downloadPoster } = await import('../lib/poster.js');
      await downloadPoster();
      say(t('downloaded'));
    } catch {
      say(t('downloadFailed'));
    }
    setBusy(false);
  };

  return (
    <article ref={reveal} id="qr-poster" className="card p-md md:p-lg flex flex-col gap-md justify-between scroll-mt-16">
      <CardTitle k="qrHeading" short="qrHeadingShort" sub="qrSub" subShort="qrSubShort" />

      <div className="rounded-xl overflow-hidden border border-line bg-inset">
        <div className="bg-bar text-on-bar px-md py-sm flex items-center justify-between gap-sm">
          <p className="flex items-center gap-xs text-label-sm">
            <Icon name="local_pharmacy" className="text-title-md" />
            <T k="qrBadge" />
          </p>
          <ActiveChip small />
        </div>
        <div className="p-md flex flex-col md:flex-row items-center text-center md:text-left gap-sm md:gap-md">
          {/* Always dark on white, even in high contrast, so every phone camera can read it */}
          <div className="p-md md:p-sm rounded-xl bg-white text-[#005454] border border-line flex flex-col items-center gap-xs shrink-0">
            {/* PNG made once by the backend when the shop signs up */}
            <img src={store.qr} width="128" height="128" loading="lazy" decoding="async" alt={t('qrAlt', { t: store.url })}
              className="w-32 h-32 md:w-28 md:h-28 [image-rendering:pixelated]" />
            <span className="inline-flex items-center gap-xs text-label-sm">
              <Icon name="qr_code_scanner" className="text-body-md" />
              <T k="qrScan" />
            </span>
          </div>
          <div className="flex flex-col items-center md:items-start gap-xs min-w-0">
            <h3 className="text-title-md">{store.name[lang]}</h3>
            <p className="px-sm py-xs rounded bg-tint text-on-tint font-mono text-mono-sm tabular-nums">DL: {store.licenceNo}</p>
            <p className="text-label-sm text-muted"><T k="qrHint" /></p>
          </div>
        </div>
      </div>

      <div className="p-sm rounded-lg bg-inset border border-line flex items-center justify-between gap-sm">
        <div className="min-w-0">
          <p className="text-label-sm text-muted"><T k="url" /></p>
          <p className="font-mono text-mono-sm leading-6 break-all">{store.url}</p>
        </div>
        <CopyButton text={store.url} label={t('url')} iconOnPhone />
      </div>

      <button type="button" onClick={download} disabled={busy} className="btn-primary w-full px-md py-sm rounded-lg text-label-lg">
        <Icon name="download" className="text-title-md" />
        <T k={busy ? 'downloading' : 'download'} />
      </button>
    </article>
  );
}
