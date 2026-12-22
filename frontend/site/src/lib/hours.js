import { days } from '../i18n.js';

const IST = 5.5 * 60 * 60 * 1000;
// A Date whose UTC fields read as India time, whatever the phone's own timezone is
const toIST = (date) => new Date(+date + IST);

const minutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// { open, time }: time is when the shop closes (if open) or next opens (if closed). Assumes closing before midnight.
export function getStatus(hours, date = new Date()) {
  const now = toIST(date);
  const today = now.getUTCDay();
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const slot = hours[today];
  if (slot && mins >= minutes(slot[0]) && mins < minutes(slot[1])) return { open: true, time: slot[1] };
  if (slot && mins < minutes(slot[0])) return { open: false, time: slot[0] };
  for (let i = 1; i <= 7; i++) {
    const next = hours[(today + i) % 7];
    if (next) return { open: false, time: next[0] };
  }
  return { open: false, time: null };
}

// Joins neighbouring days with the same timing: "Monday – Saturday". The week starts on Monday.
export function groupHours(hours, lang, short) {
  const full = (d) => days[d][lang === 'hi' ? 1 : 0];
  const name = (d) => (short && lang !== 'hi' ? full(d).slice(0, 3) : full(d));
  const groups = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const key = hours[d]?.join('-') ?? null;
    const last = groups.at(-1);
    if (last && last.key === key) last.to = d;
    else groups.push({ key, from: d, to: d, slot: hours[d] });
  }
  return groups.map((g) => ({
    label: g.from === g.to ? full(g.from) : `${name(g.from)} – ${name(g.to)}`,
    slot: g.slot,
  }));
}

export const daysSince = (iso, now = new Date()) =>
  Math.max(0, Math.floor(toIST(now) / 864e5) - Math.floor(toIST(new Date(iso)) / 864e5));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(iso) {
  const d = toIST(new Date(iso));
  return {
    date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    time: formatTime(`${d.getUTCHours()}:${d.getUTCMinutes()}`),
  };
}
