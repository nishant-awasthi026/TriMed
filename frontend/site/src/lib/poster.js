// Makes the A4 counter poster and saves it as a PNG. Loaded only when the button is pressed.
// The drawing is shared with the owner dashboard: ../../../shared/poster.js
import { store } from '../data/store.js';
import { makePoster, savePoster } from '../../../shared/poster.js';

export async function downloadPoster() {
  const blob = await makePoster(store, { qr: store.qr, url: store.url });
  const id = store.url.split('/').filter(Boolean).pop();
  const href = savePoster(blob, `${id}-poster-a4.png`);
  setTimeout(() => URL.revokeObjectURL(href), 60000);
}
