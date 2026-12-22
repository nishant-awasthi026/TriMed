import { createRoot } from 'react-dom/client';
import './index.css';
import { store } from './data/store.js';
import { cdnFile } from './lib/cdn.js';
import App from './App.jsx';

// Saved contrast and text size. This used to be an inline script, which the
// server's Content-Security-Policy blocks; the page shows a skeleton until here anyway.
try {
  const d = document.documentElement;
  if (localStorage.getItem('contrast') === '1') d.classList.add('dark');
  if (localStorage.getItem('scale')) d.dataset.scale = localStorage.getItem('scale');
} catch { /* private mode */ }

const root = createRoot(document.getElementById('root'));

const Message = ({ title, text, retry }) => (
  <main className="min-h-screen flex items-center justify-center p-md">
    <div className="card p-lg max-w-md w-full flex flex-col items-center gap-md text-center">
      <h1 className="font-headline text-headline-lg">{title}</h1>
      <p className="text-body-md text-muted">{text}</p>
      {retry && <button type="button" onClick={() => location.reload()} className="btn-primary px-md py-sm rounded-lg text-label-lg">Try again</button>}
    </div>
  </main>
);

function describe(details) {
  const title = `${details.name.en} – Licence, Pharmacist & Medicine Stock`;
  document.title = title;
  const meta = document.createElement('meta');
  meta.name = 'description';
  meta.content = `${details.name.en}, ${details.area.en}. Drug licence no. ${details.licenceNo}, registered pharmacist and weekly medicine stock.`;
  document.head.append(meta);
}

// The details file was already requested by <link rel="preload"> in the HTML,
// so this fetch is usually answered from that download.
cdnFile('details')
  .then((details) => {
    if (!details) {
      document.title = 'Shop not found';
      root.render(<Message title="This website is not ready yet" text="The shop has not published its details yet. Please check again later." />);
      return;
    }
    Object.assign(store, details);
    describe(details);
    root.render(<App />);
  })
  .catch(() => {
    root.render(<Message title="Could not load the shop" text="Check your internet connection and try again." retry />);
  });
