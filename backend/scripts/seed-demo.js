// Fills the LOCAL database with demo shops, so the dashboard and the /insight page have something to show.
// Run: npm run seed        (adds about 60 demo shops, removing old demo shops first)
//      npm run seed -- --clear   (only removes the demo shops)
// Every demo shop id starts with "demo". Real shops are never touched.

const config = require('../src/config/config');

if (config.isProduction) {
  console.error('seed-demo is for local development only.');
  process.exit(1);
}

const db = require('../src/utils/db');
const storeModel = require('../src/models/storeModel');
const medicineModel = require('../src/models/medicineModel');
const publishService = require('../src/services/publishService');
const qrService = require('../src/services/qrService');
const { hashPassword } = require('../src/utils/password');

const DAY = 24 * 60 * 60 * 1000;
const SHOPS = 60;

// same numbers on every run
let seed = 2026;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (list) => list[Math.floor(random() * list.length)];
const chance = (p) => random() < p;

// [city, pincode, how often it is picked]
const CITIES = [
  ['Lucknow', '226001', 9], ['Kanpur', '208001', 6], ['Varanasi', '221001', 5], ['Prayagraj', '211001', 4],
  ['Agra', '282001', 4], ['Ghaziabad', '201001', 3], ['Noida', '201301', 3], ['Gorakhpur', '273001', 3],
  ['Meerut', '250001', 2], ['Bareilly', '243001', 2], ['Ayodhya', '224001', 2], ['Jhansi', '284001', 1],
  ['Delhi', '110001', 3], ['Jaipur', '302001', 2], ['Patna', '800001', 2], ['Bhopal', '462001', 1],
  ['Indore', '452001', 1], ['Mumbai', '400001', 2], ['Pune', '411001', 1], ['Ahmedabad', '380001', 1],
  ['Kolkata', '700001', 1], ['Bengaluru', '560001', 1], ['Hyderabad', '500001', 1], ['Dehradun', '248001', 1],
];
const cityBag = CITIES.flatMap(([city, pin, weight]) => Array(weight).fill([city, pin]));

const SURNAMES = [
  ['Sharma', 'शर्मा'], ['Gupta', 'गुप्ता'], ['Verma', 'वर्मा'], ['Agarwal', 'अग्रवाल'], ['Mishra', 'मिश्रा'],
  ['Yadav', 'यादव'], ['Pandey', 'पांडे'], ['Tiwari', 'तिवारी'], ['Srivastava', 'श्रीवास्तव'], ['Jain', 'जैन'],
  ['Saxena', 'सक्सेना'], ['Shukla', 'शुक्ला'], ['Dubey', 'दुबे'], ['Chauhan', 'चौहान'], ['Bansal', 'बंसल'],
];
const KINDS = [['Medical Store', 'मेडिकल स्टोर'], ['Medical Hall', 'मेडिकल हॉल'], ['Pharmacy', 'फार्मेसी'], ['Medicos', 'मेडिकोज़'], ['Chemist', 'केमिस्ट']];
const AREAS = ['Main Market', 'Civil Lines', 'Station Road', 'Sadar Bazaar', 'Hospital Road', 'Gandhi Nagar'];

const MEDICINES = [
  ['Dolo 650 Tablet', 'Paracetamol 650 mg', 'Micro Labs'], ['Crocin Advance', 'Paracetamol 500 mg', 'GSK'],
  ['Augmentin 625 Duo', 'Amoxycillin + Clavulanic Acid', 'GSK'], ['Azithral 500', 'Azithromycin 500 mg', 'Alembic'],
  ['Pan 40', 'Pantoprazole 40 mg', 'Alkem'], ['Pantocid DSR', 'Pantoprazole + Domperidone', 'Sun Pharma'],
  ['Glycomet-GP 1', 'Glimepiride + Metformin', 'USV'], ['Telma 40', 'Telmisartan 40 mg', 'Glenmark'],
  ['Amlong 5', 'Amlodipine 5 mg', 'Micro Labs'], ['Ecosprin 75', 'Aspirin 75 mg', 'USV'],
  ['Atorva 10', 'Atorvastatin 10 mg', 'Zydus'], ['Thyronorm 50', 'Thyroxine 50 mcg', 'Abbott'],
  ['Montair LC', 'Montelukast + Levocetirizine', 'Cipla'], ['Allegra 120', 'Fexofenadine 120 mg', 'Sanofi'],
  ['Cetzine', 'Cetirizine 10 mg', 'Dr Reddys'], ['Asthalin Inhaler', 'Salbutamol 100 mcg', 'Cipla'],
  ['Shelcal 500', 'Calcium + Vitamin D3', 'Torrent'], ['Becosules', 'Vitamin B-complex', 'Pfizer'],
  ['Limcee', 'Vitamin C 500 mg', 'Abbott'], ['Electral Powder', 'Oral Rehydration Salts', 'FDC'],
  ['Digene Gel', 'Antacid', 'Abbott'], ['Combiflam', 'Ibuprofen + Paracetamol', 'Sanofi'],
  ['Volini Gel', 'Diclofenac gel', 'Sun Pharma'], ['Betadine', 'Povidone Iodine', 'Win-Medicare'],
  ['Neurobion Forte', 'Vitamin B12', 'Procter and Gamble'], ['Zincovit', 'Multivitamin + Zinc', 'Apex'],
  ['Ondem 4', 'Ondansetron 4 mg', 'Alkem'], ['Norflox TZ', 'Norfloxacin + Tinidazole', 'Cipla'],
  ['Metrogyl 400', 'Metronidazole 400 mg', 'JB Chemicals'], ['Liv 52', 'Herbal liver tonic', 'Himalaya'],
  ['Benadryl Syrup', 'Diphenhydramine', 'Johnson and Johnson'], ['Ascoril LS', 'Ambroxol + Levosalbutamol', 'Glenmark'],
  ['Calpol 500', 'Paracetamol 500 mg', 'GSK'], ['Rantac 150', 'Ranitidine 150 mg', 'JB Chemicals'],
  ['Meftal Spas', 'Mefenamic Acid + Dicyclomine', 'Blue Cross'], ['Okacet', 'Cetirizine 10 mg', 'Cipla'],
  ['Moov Cream', 'Pain relief cream', 'Reckitt'], ['ORS Apple', 'Oral Rehydration Salts', 'FDC'],
  ['Januvia 50', 'Sitagliptin 50 mg', 'MSD'], ['Ecosprin AV 75', 'Aspirin + Atorvastatin', 'USV'],
];

const VARIANTS = ['Forte', 'Plus', 'DS', 'SR', 'MR', 'XR', 'Kid', 'Max', 'Gold', 'Active', 'Syrup', 'Drops'];

function clearDemoShops() {
  const result = db.prepare("DELETE FROM stores WHERE store_id LIKE 'demo%'").run();
  console.log(`Removed ${result.changes} old demo shops.`);
}

function makeDetails(i, city, pincode, surname, kind) {
  const area = pick(AREAS);
  const hindi = chance(0.45);
  return {
    name: { en: `${surname[0]} ${kind[0]}`, hi: hindi ? `${surname[1]} ${kind[1]}` : `${surname[0]} ${kind[0]}` },
    licenceNo: `DEMO-${city.slice(0, 3).toUpperCase()}-${String(10000 + i * 37)}`,
    licenceHolder: { en: `Demo Owner ${i}`, hi: `Demo Owner ${i}` },
    address: { en: `Demo address ${i}, ${area}, ${city} ${pincode}`, hi: `Demo address ${i}, ${area}, ${city} ${pincode}` },
    area: { en: `${area}, ${city}`, hi: `${area}, ${city}` },
    landmark: chance(0.4) ? { en: 'Near the main crossing', hi: 'मुख्य चौराहे के पास' } : null,
    city,
    pincode,
    pharmacist: { name: { en: `Demo Pharmacist ${i}, D.Pharm`, hi: `Demo Pharmacist ${i}, D.Pharm` }, regNo: `DEMO-REG-${1000 + i}` },
    phone: `12345${String(10000 + i).slice(1)}`,
    whatsapp: chance(0.8) ? `12345${String(10000 + i).slice(1)}` : null,
    email: chance(0.25) ? `demo${i}@example.com` : null,
    mapUrl: chance(0.55) ? 'https://maps.google.com/?q=demo' : null,
    rating: chance(0.35) ? { score: 4 + Math.round(random() * 9) / 10, reviews: 10 + Math.floor(random() * 300) } : null,
    hours: Array.from({ length: 7 }, (_, day) => (day === 0 && chance(0.4) ? null : ['09:00', '21:30'])),
    emergencyUntil: null,
  };
}

async function main() {
  clearDemoShops();
  if (process.argv.includes('--clear')) return;

  const passwordHash = await hashPassword('Demo@12345');
  const now = Date.now();

  for (let i = 1; i <= SHOPS; i++) {
    const [city, pincode] = pick(cityBag);
    const surname = pick(SURNAMES);
    const kind = pick(KINDS);
    const storeId = `demo${surname[0].toLowerCase().slice(0, 10)}${100 + i}`;

    // more shops joined in recent weeks (growth)
    const joined = now - Math.floor(83 * random() ** 2 * DAY) - Math.floor(random() * DAY);
    storeModel.createStore(storeId, passwordHash, new Date(joined).toISOString(), `${surname[0]} ${kind[0]}`, null);
    await qrService.createQr(storeId);

    // some shops only sign up and never fill the details
    if (chance(0.15)) continue;

    const detailsAt = Math.min(now, joined + Math.floor(random() * 2 * DAY));
    storeModel.saveDetails(storeId, makeDetails(i, city, pincode, surname, kind), new Date(detailsAt).toISOString());
    await publishService.publish(storeId, 'details');

    if (chance(0.1)) continue; // live, but no medicines yet

    const count = Math.max(5, Math.floor(8 + random() ** 1.8 * 170)); // at most 40 x 13 names exist
    // the base list first, then variants ("Pan 40 Forte") until the shop has enough
    const list = [...MEDICINES].sort(() => random() - 0.5).slice(0, Math.min(count, MEDICINES.length));
    const used = new Set(list.map(([name]) => name));
    while (list.length < count) {
      const [name, generic, maker] = pick(MEDICINES);
      const variant = `${name} ${pick(VARIANTS)}`;
      if (!used.has(variant)) { used.add(variant); list.push([variant, generic, maker]); }
    }

    // how long ago the stock was last updated
    const roll = random();
    const age = roll < 0.55 ? random() * 6 : roll < 0.82 ? 8 + random() * 20 : 31 + random() * 50;
    const stockAt = new Date(Math.max(detailsAt, now - age * DAY)).toISOString();

    for (const [name, generic, maker] of list) {
      const r = random();
      const status = r < 0.72 ? 'in' : r < 0.9 ? 'low' : 'out';
      medicineModel.insert(storeId, { name, generic, maker, status, qty: status === 'out' ? 0 : 1 + Math.floor(random() * 80) }, stockAt);
    }
    storeModel.markStockChanged(storeId, stockAt);
    await publishService.publish(storeId, 'stock');
  }

  console.log(`Added ${SHOPS} demo shops (password for each: Demo@12345).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
