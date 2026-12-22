import { store } from '../data/store.js';
import { formatTime, groupHours } from '../lib/hours.js';
import { CardTitle, CopyButton, Icon, Img, RatingChip, T, useApp } from '../components/ui.jsx';
import { reveal } from '../lib/motion.js';

export default function Contact() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-md md:gap-lg items-stretch">
      <DirectContact />
      <Location />
      <Hours />
      <Helpline />
    </div>
  );
}

function ContactRow({ icon, tile, k, short, value, href, small }) {
  const { t } = useApp();
  return (
    <div className="inset-row">
      <div className="flex items-center gap-sm min-w-0">
        <div className={`hidden md:flex w-10 h-10 rounded-lg items-center justify-center shrink-0 ${tile}`}>
          <Icon name={icon} className="text-title-md" />
        </div>
        <div className="min-w-0">
          <p className="text-label-sm text-muted"><T k={k} short={short} /></p>
          <p className={`font-mono tabular-nums ${small ? 'text-mono-sm leading-6 break-all' : 'text-mono-md leading-6'}`}>
            <a href={href} className="tap hover:underline">{value}</a>
          </p>
        </div>
      </div>
      <CopyButton text={value} label={t(k)} />
    </div>
  );
}

function DirectContact() {
  const { status } = useApp();
  return (
    <article ref={reveal} className="card p-md md:p-lg flex flex-col justify-between gap-md">
      <div className="flex flex-col gap-md">
        <CardTitle k="contactHeading" short="contactHeadingShort" sub="contactSub" subShort="contactSubShort">
          {status && (
            <span className={`chip ${status.open ? 'bg-success-c text-on-success-c' : 'bg-error-c text-on-error-c'}`}>
              <Icon name="support_agent" className="text-body-md" />
              <T k={status.open ? 'deskOpen' : 'deskClosed'} />
            </span>
          )}
        </CardTitle>
        <ContactRow icon="call" tile="bg-tint text-primary" k="phone" value={store.phone.display} href={`tel:${store.phone.dial}`} />
        {store.whatsapp && <ContactRow icon="chat" tile="bg-success-c text-on-success-c" k="whatsappDesk" value={store.whatsapp.display} href={`https://wa.me/${store.whatsapp.dial}`} />}
        {store.email && <ContactRow icon="mail" tile="bg-tile text-muted" k="email" short="emailShort" value={store.email} href={`mailto:${store.email}`} small />}
      </div>
      <div className={`grid ${store.whatsapp ? 'grid-cols-2' : 'grid-cols-1'} gap-sm md:gap-md md:pt-xs`}>
        <a href={`tel:${store.phone.dial}`} className="btn-primary px-md py-sm rounded-lg text-label-lg">
          <Icon name="call" className="text-title-md" />
          <T k="call" />
        </a>
        {store.whatsapp && (
          <a href={`https://wa.me/${store.whatsapp.dial}`} target="_blank" rel="noopener noreferrer" className="btn-quiet bg-card px-md py-sm rounded-lg text-label-lg">
            <Icon name="chat" className="text-title-md" />
            <T k="whatsapp" />
          </a>
        )}
      </div>
    </article>
  );
}

function Location() {
  const { lang, t, copy } = useApp();
  return (
    <article ref={reveal} className="card overflow-hidden flex flex-col">
      <Img name="storefront" alt={t('storefrontPhoto', { t: store.name[lang] })}
        sizes="(min-width: 1152px) 540px, (min-width: 768px) calc(50vw - 36px), calc(100vw - 34px)"
        className="w-full h-40 md:h-48 object-cover border-b border-line" />
      <div className="p-md md:p-lg flex flex-col flex-1 gap-sm md:gap-md">
        <div className="flex items-start justify-between gap-sm">
          <div>
            <h2 className="font-headline text-headline-md"><T k="locationHeading" short="locationHeadingShort" /></h2>
            {store.landmark && <p className="text-body-md text-muted"><T k="landmark" v={{ t: store.landmark[lang] }} /></p>}
          </div>
          {store.rating && <RatingChip score={store.rating.score} />}
        </div>
        <div className="p-sm md:p-md rounded-lg bg-inset flex flex-col gap-xs">
          <p className="hidden md:block text-label-sm text-muted"><T k="fullAddress" /></p>
          <p className="text-body-md">{store.address[lang]}</p>
        </div>
        <div className="flex items-stretch gap-sm md:gap-md mt-auto">
          {store.mapUrl && (
            <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 px-md py-sm rounded-lg text-label-lg">
              <Icon name="directions" className="text-title-md" />
              <T k="openMaps" short="openMapsShort" />
            </a>
          )}
          <button type="button" onClick={() => copy(store.address[lang])} className="btn-quiet bg-card px-md py-sm rounded-lg text-label-sm md:text-label-lg shrink-0">
            <Icon name="content_copy" className="text-body-md md:text-title-md" />
            <T k="copyAddress" short="copy" />
          </button>
        </div>
      </div>
    </article>
  );
}

function Hours() {
  const { lang, t } = useApp();
  const openDays = store.hours.filter(Boolean).length;
  const phoneLabels = groupHours(store.hours, lang, true).map((g) => g.label);
  const rows = groupHours(store.hours, lang).map((g, i) => ({
    label: g.label,
    phoneLabel: phoneLabels[i],
    value: g.slot ? g.slot.map(formatTime).join(' – ') : t('closed'),
  }));
  if (store.emergencyUntil) {
    rows.push({ label: t('emergency'), phoneLabel: t('emergency'), value: t('until', { t: formatTime(store.emergencyUntil) }), muted: true });
  }
  return (
    <article ref={reveal} className="card p-md md:p-lg flex flex-col gap-sm md:gap-md">
      <div className="flex items-start justify-between gap-sm">
        <div>
          <h2 className="font-headline text-headline-md"><T k="hoursHeading" short="hoursHeadingShort" /></h2>
          {openDays === 7 && <p className="hidden md:block text-body-md text-muted"><T k="hoursSub" /></p>}
        </div>
        <span className="chip bg-tint text-on-tint">
          <Icon name="schedule" className="hidden md:block text-body-md" />
          <T k="nDays" v={{ n: openDays }} />
        </span>
      </div>
      <dl className="divide-y divide-line border border-line rounded-lg overflow-hidden">
        {rows.map(({ label, phoneLabel, value, muted }, i) => (
          <div key={label} className="px-sm md:px-md py-sm odd:bg-inset flex items-center justify-between gap-sm md:gap-md">
            <dt className="text-title-md">
              <span className="md:hidden">{phoneLabel}</span>
              <span className="hidden md:inline">{label}</span>
            </dt>
            <dd className={`font-mono text-mono-sm md:text-mono-md tabular-nums text-right ${i === 0 ? 'text-primary' : muted ? 'text-muted' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="hidden md:flex flex-wrap gap-sm">
        {[['accessible', 'wheelchair'], ['elderly', 'senior'], ['ac_unit', 'coldChain']].map(([icon, k]) => (
          <li key={k} className="chip bg-track text-muted">
            <Icon name={icon} className="text-body-md text-primary" />
            <T k={k} />
          </li>
        ))}
      </ul>
    </article>
  );
}

function Helpline() {
  const { lang, t } = useApp();
  const { name, regNo } = store.pharmacist;
  return (
    <article ref={reveal} className="card p-md md:p-lg flex flex-col justify-between gap-sm md:gap-md">
      <div className="flex flex-col gap-sm md:gap-md">
        <div>
          <h2 className="font-headline text-headline-md"><T k="helplineHeading" short="helplineHeadingShort" /></h2>
          <p className="hidden md:block text-body-md text-muted"><T k="helplineSub" /></p>
        </div>
        <div className="flex items-center gap-sm md:gap-md p-sm md:p-md rounded-lg bg-inset">
          <Img name="pharmacist" alt={t('pharmacistPhoto', { t: name[lang] })} sizes="56px"
            className="w-12 h-12 md:w-14 md:h-14 rounded-lg object-cover border border-line shrink-0" />
          <div className="min-w-0">
            <p className="text-title-md">{name[lang]}</p>
            <p className="md:hidden font-mono text-mono-sm text-muted tabular-nums">{regNo}</p>
            <p className="hidden md:block text-label-sm text-muted"><T k="inCharge" v={{ t: regNo }} /></p>
            <p className="hidden md:block font-mono text-mono-sm text-primary tabular-nums">DL: {store.licenceNo}</p>
          </div>
        </div>
      </div>
      <div className="inset-row border border-line">
        <div>
          <p className="text-label-sm text-muted"><T k="fsda" short="fsdaShort" /></p>
          <p className="font-mono text-mono-md leading-6 tabular-nums">{store.helpline.display}</p>
        </div>
        <a href={`tel:${store.helpline.dial}`} className="btn-quiet tap px-sm py-xs md:px-md md:py-sm rounded text-label-sm shrink-0">
          <Icon name="call" className="hidden md:block text-body-md" />
          <T k="tollFree" />
        </a>
      </div>
    </article>
  );
}
