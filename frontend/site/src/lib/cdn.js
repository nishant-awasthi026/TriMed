// Where the shop's files live. The server writes the CDN address into the page
// (<meta name="cdn">); the dev server falls back to /cdn, which it proxies to the backend.
const cdn = document.querySelector('meta[name="cdn"]')?.content || '/cdn';

// nishantavasti.in/sharmamedical482 -> "sharmamedical482"
export const storeId = location.pathname.split('/')[1] || '';

// kind: 'details' | 'stock'. Returns null when the file does not exist yet.
export async function cdnFile(kind) {
  const res = await fetch(`${cdn}/${storeId}-${kind}.json`);
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) throw new Error(`Could not load ${kind} (${res.status})`);
  return res.json();
}
