const insightModel = require('../models/insightModel');

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;
const IST = 5.5 * 60 * 60 * 1000;
const WEEKS_SHOWN = 12;

// a complete profile has all 10 of these (each one is 10%)
const PROFILE_ITEMS = [
  { label: 'Shop details', done: (s) => s.name_en !== null },
  { label: 'Medicine list', done: (s) => s.medicines > 0 },
  { label: 'Pharmacist photo', done: (s) => s.pharmacist_photo_v !== null },
  { label: 'Shop photo', done: (s) => s.storefront_photo_v !== null },
  { label: 'Google Maps link', done: (s) => Boolean(s.map_url) },
  { label: 'WhatsApp number', done: (s) => Boolean(s.whatsapp) },
  { label: 'Hindi shop name', done: (s) => Boolean(s.name_hi) && s.name_hi !== s.name_en },
  { label: 'Google rating', done: (s) => s.rating_score !== null },
  { label: 'Landmark', done: (s) => Boolean(s.landmark_en) },
  { label: 'Email', done: (s) => Boolean(s.email) },
];

const MEDICINE_BUCKETS = [[0, 0], [1, 10], [11, 25], [26, 50], [51, 100], [101, 250], [251, Infinity]];
const COMPLETION_BUCKETS = [[0, 20], [21, 40], [41, 60], [61, 80], [81, 100]];

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const time = (iso) => (iso ? Date.parse(iso) : null);

// Monday 00:00 in India, as a timestamp
function weekStart(ms) {
  const d = new Date(ms + IST);
  const sinceMonday = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - sinceMonday) - IST;
}

// "  lucknow " -> "Lucknow"
function cleanCity(city) {
  return city.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function bucketLabel([from, to]) {
  if (from === to) return String(from);
  return to === Infinity ? `${from}+` : `${from}-${to}`;
}

function countInBuckets(values, buckets) {
  return buckets.map((bucket) => ({
    label: bucketLabel(bucket),
    count: values.filter((v) => v >= bucket[0] && v <= bucket[1]).length,
  }));
}

function getInsights(now = Date.now()) {
  const shops = insightModel.listShops().map((s) => {
    const done = PROFILE_ITEMS.map((item) => item.done(s));
    return { ...s, done, completion: done.filter(Boolean).length * 10 };
  });

  const live = shops.filter((s) => s.name_en !== null);
  const withStock = shops.filter((s) => s.medicines > 0);
  const activeWeek = live.filter((s) => time(s.stock_updated_at) >= now - WEEK);
  const medicines = shops.reduce((sum, s) => sum + s.medicines, 0);

  // new shops per week, oldest first
  const firstWeek = weekStart(now) - (WEEKS_SHOWN - 1) * WEEK;
  const signupsByWeek = Array.from({ length: WEEKS_SHOWN }, (_, i) => ({
    week: new Date(firstWeek + i * WEEK + IST).toISOString().slice(0, 10),
    count: 0,
  }));
  for (const s of shops) {
    const index = Math.floor((time(s.created_at) - firstWeek) / WEEK);
    if (index >= 0 && index < WEEKS_SHOWN) signupsByWeek[index].count++;
  }

  // how old each live shop's medicine list is
  const freshness = { week: 0, month: 0, older: 0, never: 0 };
  for (const s of live) {
    const updated = time(s.stock_updated_at);
    if (updated === null || s.medicines === 0) freshness.never++;
    else if (updated >= now - WEEK) freshness.week++;
    else if (updated >= now - 30 * DAY) freshness.month++;
    else freshness.older++;
  }

  // shops per city (only live shops have a city)
  const cityMap = new Map();
  for (const s of live) {
    if (!s.city) continue;
    const name = cleanCity(s.city);
    const city = cityMap.get(name) || { city: name, pincode: s.pincode, shops: 0, medicines: 0, activeWeek: 0 };
    city.shops++;
    city.medicines += s.medicines;
    if (time(s.stock_updated_at) >= now - WEEK) city.activeWeek++;
    cityMap.set(name, city);
  }
  const cities = [...cityMap.values()].sort((a, b) => b.shops - a.shops || a.city.localeCompare(b.city));

  const stockMix = { in: 0, low: 0, out: 0 };
  for (const row of insightModel.getStockMix()) stockMix[row.status] = row.total;

  // which profile items live shops skip the most
  const missing = PROFILE_ITEMS.slice(1)
    .map((item, i) => ({ label: item.label, shops: live.filter((s) => !s.done[i + 1]).length }))
    .sort((a, b) => b.shops - a.shops);

  const newThisWeek = shops.filter((s) => time(s.created_at) >= now - WEEK).length;
  const newLastWeek = shops.filter((s) => time(s.created_at) >= now - 2 * WEEK && time(s.created_at) < now - WEEK).length;
  const avgCompletion = shops.length ? Math.round(shops.reduce((sum, s) => sum + s.completion, 0) / shops.length) : 0;

  return {
    generatedAt: new Date(now).toISOString(),
    totals: {
      shops: shops.length,
      live: live.length,
      withStock: withStock.length,
      activeWeek: activeWeek.length,
      activeShare: percent(activeWeek.length, live.length),
      newThisWeek,
      newLastWeek,
      medicines,
      avgMedicines: withStock.length ? Math.round(medicines / withStock.length) : 0,
      avgCompletion,
      hindiShare: percent(live.filter((s) => s.done[6]).length, live.length),
      cities: cities.length,
      stuck: shops.filter((s) => s.details_needs_publish === 1 || s.stock_needs_publish === 1).length,
    },
    funnel: [
      { label: 'Signed up', count: shops.length },
      { label: 'Website live', count: live.length },
      { label: 'Medicines added', count: withStock.length },
      { label: 'Updated this week', count: activeWeek.length },
      { label: 'Profile 80%+', count: shops.filter((s) => s.completion >= 80).length },
    ],
    signupsByWeek,
    freshness,
    stockMix,
    medicinesPerShop: countInBuckets(live.map((s) => s.medicines), MEDICINE_BUCKETS),
    completion: countInBuckets(shops.map((s) => s.completion), COMPLETION_BUCKETS),
    missing,
    cities,
    topMedicines: insightModel.getTopMedicines(8),
  };
}

module.exports = { getInsights };
