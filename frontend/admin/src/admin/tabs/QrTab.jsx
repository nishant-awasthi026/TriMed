import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { CopyButton, Icon, Spinner, useToast } from '../ui.jsx';

export default function QrTab({ account }) {
  const say = useToast();
  const [busy, setBusy] = useState(false);
  const [making, setMaking] = useState(false);
  const [poster, setPoster] = useState(null); // object URL of the last poster, shown as a preview
  const { link, qr, storeId, name } = account;
  const shortLink = link.replace(/^https?:\/\//, '');
  const shareText = `${name}: licence, pharmacist and medicine stock\n${link}`;

  // fetch + blob, because the download attribute is ignored for files on another domain (the CDN)
  const download = async () => {
    setBusy(true);
    try {
      const res = await fetch(qr);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: `${storeId}-qr.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      say('Could not download. Press and hold the QR to save it.', { tone: 'error' });
    }
    setBusy(false);
  };

  useEffect(() => () => { if (poster) URL.revokeObjectURL(poster); }, [poster]);

  // Draws the poster here from the saved details (the same drawing as the website's button) and downloads it
  const makeA4 = async () => {
    setMaking(true);
    try {
      const [{ details }, { makePoster, savePoster }] = await Promise.all([
        api('/details'),
        import('../../../../shared/poster.js'),
      ]);
      if (!details) {
        say('Fill your shop details first. The poster uses them.', { tone: 'error' });
      } else {
        const blob = await makePoster(details, { qr, url: link });
        setPoster(savePoster(blob, `${storeId}-poster-a4.png`));
        say('Poster downloaded. Print it on A4 paper.');
      }
    } catch (e) {
      say(e?.status !== undefined ? e.message : 'Could not make the poster. Check your internet and try again.', { tone: 'error' });
    }
    setMaking(false);
  };

  return (
    <div className="flex flex-col gap-md">
      {!account.hasDetails && (
        <div className="card bg-warning-c/60 border-[rgb(var(--on-warning-c)/0.3)] p-md flex flex-col sm:flex-row sm:items-center gap-sm">
          <p className="flex-1 text-body-md text-on-warning-c">Your link and QR open your website after you submit your shop details.</p>
          <button type="button" onClick={() => { location.hash = 'details'; }} className="btn-primary pill shrink-0">
            Fill shop details<Icon name="arrow_forward" className="text-title-md" />
          </button>
        </div>
      )}

      <section className="card p-md sm:p-lg flex flex-col sm:flex-row items-center gap-lg">
        {/* dark on white always, so every phone camera can read it */}
        <div className="p-sm rounded-xl bg-white border border-line shrink-0">
          <img src={qr} alt={`QR code for ${shortLink}`} width="200" height="200" className="w-48 h-48 sm:w-52 sm:h-52 [image-rendering:pixelated]" />
        </div>
        <div className="flex flex-col gap-md w-full min-w-0 items-center sm:items-start text-center sm:text-left">
          <div className="min-w-0 w-full">
            <p className="text-label-sm text-muted">Your website</p>
            <p className="font-mono text-mono-md sm:text-[1.0625rem] sm:leading-7 break-all">{shortLink}</p>
          </div>
          <div className="flex flex-wrap justify-center sm:justify-start gap-sm">
            <CopyButton text={link} label="Copy link" />
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="btn-quiet pill">
              <Icon name="chat" className="text-title-md" />WhatsApp
            </a>
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn-ghost pill">
              <Icon name="open_in_new" className="text-title-md" />Open
            </a>
          </div>
        </div>
      </section>

      <section className="card p-md sm:p-lg flex flex-col gap-md">
        <div>
          <h2 className="font-headline text-headline-md">Put it on your counter</h2>
          <p className="text-body-md text-muted">Customers scan it to see your licence, pharmacist and stock.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-sm">
          <button type="button" onClick={makeA4} disabled={making || !account.hasDetails} className="btn-primary pill-lg">
            {making ? <Spinner /> : <Icon name="print" className="text-headline-md" />}
            {making ? 'Making poster…' : 'Get the A4 poster'}
          </button>
          <button type="button" onClick={download} disabled={busy} className="btn-quiet pill-lg">
            {busy ? <Spinner /> : <Icon name="download" className="text-headline-md" />}Download QR only
          </button>
        </div>
        <p className="text-label-sm text-muted">In English and Hindi: shop name, QR, licence number and holder, pharmacist, phone, opening hours, address and the drug control helpline. Print it on A4.</p>
        {poster && (
          <figure className="flex flex-col sm:flex-row items-center sm:items-start gap-md pt-xs rise">
            <img src={poster} alt="Your A4 poster" width="2480" height="3508" className="w-40 h-auto rounded-md border border-line shadow-sm" />
            <figcaption className="text-body-md text-muted text-center sm:text-left">
              Did not download? Press and hold the poster, then choose <span className="text-ink">Save image</span>.
            </figcaption>
          </figure>
        )}
      </section>
    </div>
  );
}
