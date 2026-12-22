const IST = 5.5 * 60 * 60 * 1000;
const dayNumber = (date) => Math.floor((+new Date(date) + IST) / 864e5);

// whole days since a date, counted in India time
export const daysSince = (iso) => (iso ? Math.max(0, dayNumber(Date.now()) - dayNumber(iso)) : null);

export function agoText(iso) {
  const days = daysSince(iso);
  if (days === null) return 'never';
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}
