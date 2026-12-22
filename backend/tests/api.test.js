// API tests. Run: npm test
// Uses a temp database and a temp cdn folder, never the real ones.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

// test settings must be set before the app is loaded
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medsite-test-'));
const cdnDir = path.join(tempDir, 'cdn');
const templateDir = path.join(tempDir, 'template');
fs.mkdirSync(templateDir);
fs.writeFileSync(path.join(templateDir, 'index.html'), '<!DOCTYPE html><head><!--site-head--><title>template</title></head>');
const appDir = path.join(tempDir, 'app');
fs.mkdirSync(path.join(appDir, 'admin'), { recursive: true });
fs.writeFileSync(path.join(appDir, 'index.html'), '<!DOCTYPE html><title>landing</title>');
fs.writeFileSync(path.join(appDir, 'admin', 'index.html'), '<!DOCTYPE html><title>dashboard</title>');
fs.mkdirSync(path.join(appDir, 'insight'));
fs.writeFileSync(path.join(appDir, 'insight', 'index.html'), '<!DOCTYPE html><title>insight</title>');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = path.join(tempDir, 'test.db');
process.env.STORAGE_DRIVER = 'local';
process.env.STORAGE_LOCAL_DIR = cdnDir;
process.env.TEMPLATE_DIR = templateDir;
process.env.APP_DIR = appDir;
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.ADMIN_KEY = 'test-admin-key';
process.env.SITE_URL = 'http://localhost:4000';
process.env.CDN_URL = 'http://localhost:4000/cdn';

const request = require('supertest');
const sharp = require('sharp');
const app = require('../src/app');
const db = require('../src/utils/db');
const storage = require('../src/services/storageService');

const ADMIN = { 'x-admin-key': 'test-admin-key' };

after(() => {
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

// ---------- helpers ----------

function readCdnFile(name) {
  return JSON.parse(fs.readFileSync(path.join(cdnDir, name), 'utf8'));
}

async function createStore(storeId, password) {
  return request(app).post('/api/stores').set(ADMIN).send({ storeId, password });
}

async function loggedInAgent(storeId, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/login').send({ storeId, password });
  assert.equal(res.status, 200);
  return agent;
}

function sampleDetails() {
  return {
    name: { en: 'Sanjeevani Medical Store', hi: 'Sanjeevani Medical Store' },
    licenceNo: 'UP-LKO-20/21-48291',
    licenceHolder: { en: 'Rajesh Kumar Verma', hi: 'Rajesh Kumar Verma' },
    address: { en: 'Shop 4, Vibhuti Khand, Lucknow 226010', hi: 'Shop 4, Vibhuti Khand, Lucknow 226010' },
    area: { en: 'Gomti Nagar, Lucknow', hi: 'Gomti Nagar, Lucknow' },
    landmark: null,
    city: 'Lucknow',
    pincode: '226010',
    pharmacist: { name: { en: 'Amitabh Mishra', hi: 'Amitabh Mishra' }, regNo: 'UPPC-REG-094812' },
    phone: '5224018820',
    whatsapp: '9839045120',
    email: 'care@example.com',
    mapUrl: 'https://maps.google.com/?q=Sanjeevani',
    rating: { score: 4.8, reviews: 312 },
    hours: [['09:00', '21:00'], ['08:00', '22:30'], ['08:00', '22:30'], ['08:00', '22:30'],
      ['08:00', '22:30'], ['08:00', '22:30'], null],
    emergencyUntil: '23:30',
  };
}

// ---------- tests ----------

let owner; // logged in agent for nishant026

test('health check works', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('creating a store needs the admin key', async () => {
  const res = await request(app).post('/api/stores').send({ storeId: 'nishant026', password: 'Sanj@2026' });
  assert.equal(res.status, 401);
});

test('admin creates a store and its qr is made once', async () => {
  const res = await createStore('nishant026', 'Sanj@2026');
  assert.equal(res.status, 201);
  assert.equal(res.body.link, 'http://localhost:4000/nishant026');
  assert.equal(res.body.qrReady, true);
  assert.ok(fs.existsSync(path.join(cdnDir, 'nishant026-qr.png')));
});

test('store id rules: taken, reserved and bad shape', async () => {
  assert.equal((await createStore('nishant026', 'Another@123')).status, 409);
  assert.equal((await createStore('admin', 'Another@123')).status, 400);
  assert.equal((await createStore('9shop', 'Another@123')).status, 400);
  assert.equal((await createStore('ab', 'Another@123')).status, 400);
});

test('wrong password and unknown store give the same answer', async () => {
  const wrongPassword = await request(app).post('/api/login').send({ storeId: 'nishant026', password: 'nope' });
  const unknownStore = await request(app).post('/api/login').send({ storeId: 'nobody123', password: 'nope' });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownStore.status, 401);
  assert.equal(wrongPassword.body.error, unknownStore.body.error);
});

test('login sets a safe cookie', async () => {
  const res = await request(app).post('/api/login').send({ storeId: 'nishant026', password: 'Sanj@2026' });
  assert.equal(res.status, 200);
  const cookie = res.headers['set-cookie'][0];
  assert.match(cookie, /token=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);

  owner = await loggedInAgent('nishant026', 'Sanj@2026');
});

test('admin endpoints refuse anyone without login', async () => {
  assert.equal((await request(app).get('/api/details')).status, 401);
  assert.equal((await request(app).get('/api/stock')).status, 401);
  assert.equal((await request(app).get('/api/qr')).status, 401);
});

test('new store has no details yet', async () => {
  const res = await owner.get('/api/details');
  assert.equal(res.status, 200);
  assert.equal(res.body.details, null);
});

test('details are validated', async () => {
  const badHours = sampleDetails();
  badHours.hours[1] = ['22:00', '08:00'];
  const res = await owner.post('/api/details').send(badHours);
  assert.equal(res.status, 400);
  assert.match(res.body.error, /hours\.1/);

  const badPhone = sampleDetails();
  badPhone.phone = '+91 522';
  assert.equal((await owner.post('/api/details').send(badPhone)).status, 400);
});

test('a storeId in the body is refused (store id comes from the login)', async () => {
  const body = { ...sampleDetails(), storeId: 'someone-else' };
  const res = await owner.post('/api/details').send(body);
  assert.equal(res.status, 400);
});

test('submit details saves and writes the public details file', async () => {
  const res = await owner.post('/api/details').send(sampleDetails());
  assert.equal(res.status, 200);
  assert.equal(res.body.message, 'submitted');
  assert.equal(res.body.published, true);

  const file = readCdnFile('nishant026-details.json');
  assert.equal(file.type, 'retail');
  assert.equal(file.name.en, 'Sanjeevani Medical Store');
  assert.deepEqual(file.phone, { display: '+91 52240 18820', dial: '+915224018820' });
  assert.deepEqual(file.whatsapp, { display: '+91 98390 45120', dial: '919839045120' });
  assert.deepEqual(file.rating, { score: '4.8', reviews: 312 });
  assert.equal(file.hours[6], null);
  assert.equal(file.qr, 'http://localhost:4000/cdn/nishant026-qr.png');
  assert.equal(file.url, 'http://localhost:4000/nishant026');
  assert.equal(JSON.stringify(file).includes('password'), false);

  const saved = await owner.get('/api/details');
  assert.equal(saved.body.details.licenceNo, 'UP-LKO-20/21-48291');
  assert.equal(saved.body.needsPublish, false);
});

test('stock: add, update and remove in one request', async () => {
  const added = await owner.post('/api/stock/changes').send({
    added: [
      { name: 'Dolo 650 Tablet', generic: 'Paracetamol IP 650 mg', maker: 'Micro Labs Ltd', status: 'in', qty: 2 },
      { name: 'Azithral 500 Tablet', generic: 'Azithromycin IP 500 mg', maker: 'Alembic Pharma', status: 'out', qty: 0 },
      { name: 'Augmentin 625 Duo', status: 'low', qty: 1 },
    ],
  });
  assert.equal(added.status, 200);
  assert.equal(added.body.published, true);
  assert.equal(added.body.medicines.length, 3);

  const dolo = added.body.medicines.find((m) => m.name === 'Dolo 650 Tablet');
  const azithral = added.body.medicines.find((m) => m.name === 'Azithral 500 Tablet');

  const changed = await owner.post('/api/stock/changes').send({
    updated: [{ ...dolo, status: 'low', qty: 3 }],
    removed: [azithral.id],
  });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.medicines.length, 2);

  // public file: sorted by name, website field names, no qty
  const file = readCdnFile('nishant026-stock.json');
  assert.deepEqual(file.medicines.map((m) => m.brand), ['Augmentin 625 Duo', 'Dolo 650 Tablet']);
  assert.deepEqual(file.medicines[1], {
    brand: 'Dolo 650 Tablet', generic: 'Paracetamol IP 650 mg', status: 'low', mfr: 'Micro Labs Ltd',
  });
  assert.equal(JSON.stringify(file).includes('qty'), false);
});

test('same medicine name twice is refused (any case)', async () => {
  const res = await owner.post('/api/stock/changes').send({
    added: [{ name: 'dolo 650 tablet', status: 'in' }],
  });
  assert.equal(res.status, 409);
});

test('IDOR: one store cannot change or delete another store\'s medicine', async () => {
  await createStore('ramesh045', 'Ramesh@2026');
  const otherStore = await loggedInAgent('ramesh045', 'Ramesh@2026');

  const victimList = (await owner.get('/api/stock')).body.medicines;
  const victim = victimList[0];

  const update = await otherStore.post('/api/stock/changes').send({
    updated: [{ ...victim, name: 'Hacked', status: 'out' }],
  });
  assert.equal(update.status, 404);

  const remove = await otherStore.post('/api/stock/changes').send({ removed: [victim.id] });
  assert.equal(remove.status, 404);

  // owner's data did not change
  const after = (await owner.get('/api/stock')).body.medicines;
  assert.deepEqual(after, victimList);
});

test('a failed change saves nothing (transaction)', async () => {
  const before = (await owner.get('/api/stock')).body.medicines;
  const res = await owner.post('/api/stock/changes').send({
    added: [{ name: 'Telma 40 Tablet', status: 'in' }],
    removed: [999999],
  });
  assert.equal(res.status, 404);
  assert.deepEqual((await owner.get('/api/stock')).body.medicines, before);
});

test('cdn down: data is saved, flag stays 1, retry publishes later', async () => {
  const realUpload = storage.uploadFile;
  storage.uploadFile = async () => {
    throw new Error('cdn is down');
  };

  const res = await owner.post('/api/stock/changes').send({ added: [{ name: 'Telma 40 Tablet', status: 'in' }] });
  assert.equal(res.status, 200);
  assert.equal(res.body.published, false);
  assert.equal(res.body.message, 'Saved. Website not updated yet.');
  assert.equal((await owner.get('/api/stock')).body.needsPublish, true);

  const stuck = await request(app).get('/api/stores/stuck').set(ADMIN);
  assert.deepEqual(stuck.body.stores, [{ storeId: 'nishant026', details: false, stock: true }]);

  storage.uploadFile = realUpload;

  const retry = await owner.post('/api/publish');
  assert.equal(retry.status, 200);
  assert.equal(retry.body.stock, true);
  assert.equal((await owner.get('/api/stock')).body.needsPublish, false);
  assert.equal(readCdnFile('nishant026-stock.json').medicines.length, 3);

  const nothingLeft = await owner.post('/api/publish');
  assert.equal(nothingLeft.body.message, 'Nothing to publish');
});

test('photo upload: converted to webp and linked in details file', async () => {
  const png = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#008080' } }).png().toBuffer();

  const res = await owner.post('/api/photos/pharmacist').attach('photo', png, { filename: 'me.png', contentType: 'image/png' });
  assert.equal(res.status, 200);
  assert.equal(res.body.published, true);

  const webp = fs.readFileSync(path.join(cdnDir, 'nishant026-pharmacist.webp'));
  const info = await sharp(webp).metadata();
  assert.equal(info.format, 'webp');
  assert.equal(info.width, 480);

  const file = readCdnFile('nishant026-details.json');
  assert.match(file.photos.pharmacist, /nishant026-pharmacist\.webp\?v=\d+$/);
  assert.equal(file.photos.storefront, null);
});

test('photo upload refuses non photos and unknown kinds', async () => {
  const text = Buffer.from('not a photo');
  const fake = await owner.post('/api/photos/pharmacist').attach('photo', text, { filename: 'a.png', contentType: 'image/png' });
  assert.equal(fake.status, 415);

  const pdf = await owner.post('/api/photos/pharmacist').attach('photo', text, { filename: 'a.pdf', contentType: 'application/pdf' });
  assert.equal(pdf.status, 415);

  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } }).png().toBuffer();
  const kind = await owner.post('/api/photos/selfie').attach('photo', png, { filename: 'a.png', contentType: 'image/png' });
  assert.equal(kind.status, 404);
});

test('photo before details: saved, shown after first submit', async () => {
  const fresh = await loggedInAgent('ramesh045', 'Ramesh@2026');
  const png = await sharp({ create: { width: 100, height: 100, channels: 3, background: '#fff' } }).png().toBuffer();
  const res = await fresh.post('/api/photos/storefront').attach('photo', png, { filename: 'shop.png', contentType: 'image/png' });
  assert.equal(res.status, 200);
  assert.equal(res.body.published, false);
  assert.equal(fs.existsSync(path.join(cdnDir, 'ramesh045-details.json')), false);
});

test('qr endpoint returns the cdn file and the site link', async () => {
  const res = await owner.get('/api/qr');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    qr: 'http://localhost:4000/cdn/nishant026-qr.png',
    link: 'http://localhost:4000/nishant026',
  });
});

test('customer site: template with cdn and preload for a store id, 404 for bad ids', async () => {
  const site = await request(app).get('/nishant026');
  assert.equal(site.status, 200);
  assert.match(site.text, /template/);
  assert.match(site.text, /<meta name="cdn" content="http:\/\/localhost:4000\/cdn">/);
  assert.match(site.text, /rel="preload" as="fetch" href="http:\/\/localhost:4000\/cdn\/nishant026-details.json"/);

  assert.equal((await request(app).get('/static')).status, 404);
  assert.equal((await request(app).get('/Bad-Id')).status, 404);
});

test('landing page and dashboard pages are served', async () => {
  const landing = await request(app).get('/');
  assert.equal(landing.status, 200);
  assert.match(landing.text, /landing/);
  assert.equal(landing.headers['cache-control'], 'no-cache');

  for (const url of ['/admin', '/admin/', '/admin/login', '/admin/signup']) {
    const page = await request(app).get(url);
    assert.equal(page.status, 200, url);
    assert.match(page.text, /dashboard/);
  }
});

test('local cdn serves files with cache and cors headers', async () => {
  const res = await request(app).get('/cdn/nishant026-stock.json');
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'public, max-age=60');
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:4000');
});

test('logout clears the cookie', async () => {
  const agent = await loggedInAgent('nishant026', 'Sanj@2026');
  await agent.post('/api/logout');
  assert.equal((await agent.get('/api/details')).status, 401);
});

test('fake token is refused', async () => {
  const res = await request(app).get('/api/details').set('Cookie', 'token=abc.def.ghi');
  assert.equal(res.status, 401);
});

test('login limiter: 5 wrong tries, then blocked', async () => {
  for (let i = 0; i < 5; i++) {
    const res = await request(app).post('/api/login').send({ storeId: 'ramesh045', password: 'wrong' });
    assert.equal(res.status, 401);
  }
  const blocked = await request(app).post('/api/login').send({ storeId: 'ramesh045', password: 'Ramesh@2026' });
  assert.equal(blocked.status, 429);
});

// ---------- self sign up ----------

test('sign up: server picks the shop id, logs in, fills the form later', async () => {
  const agent = request.agent(app);
  const res = await agent.post('/api/signup').send({ shopName: 'Sharma Medical Store', phone: '9876543210', password: 'Sharma@2026' });
  assert.equal(res.status, 201);
  assert.match(res.body.storeId, /^sharmamedical\d{3}$/);
  assert.equal(res.body.link, 'http://localhost:4000/' + res.body.storeId);
  assert.equal(res.body.qrReady, true);
  assert.match(res.headers['set-cookie'][0], /HttpOnly/);

  const me = await agent.get('/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.storeId, res.body.storeId);
  assert.equal(me.body.name, 'Sharma Medical Store');
  assert.equal(me.body.hasDetails, false);
  assert.deepEqual(me.body.signup, { name: 'Sharma Medical Store', phone: '9876543210' });
  assert.equal(me.body.medicineCount, 0);

  // the new password works for a normal login too
  await loggedInAgent(res.body.storeId, 'Sharma@2026');
});

test('sign up: hindi name gets a "shop" id, two same names get different ids', async () => {
  const hindi = await request(app).post('/api/signup').send({ shopName: 'शर्मा मेडिकल', phone: '9876500000', password: 'Sharma@2026' });
  assert.equal(hindi.status, 201);
  assert.match(hindi.body.storeId, /^shop\d{3}$/);

  const a = await request(app).post('/api/signup').send({ shopName: 'Gupta Medicos', phone: '9876500001', password: 'Gupta@2026x' });
  const b = await request(app).post('/api/signup').send({ shopName: 'Gupta Medicos', phone: '9876500002', password: 'Gupta@2026x' });
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  assert.notEqual(a.body.storeId, b.body.storeId);
});

test('sign up: bad input and extra fields are refused', async () => {
  const short = await request(app).post('/api/signup').send({ shopName: 'Ok Shop', phone: '9876543210', password: 'short' });
  assert.equal(short.status, 400);
  const phone = await request(app).post('/api/signup').send({ shopName: 'Ok Shop', phone: '12345', password: 'Longpass@1' });
  assert.equal(phone.status, 400);
  const chosenId = await request(app).post('/api/signup').send({ shopName: 'Ok Shop', phone: '9876543210', password: 'Longpass@1', storeId: 'admin' });
  assert.equal(chosenId.status, 400);
});

test('sign up limiter: 5 per hour from one ip', async () => {
  // 4 sign ups already used above, so the 6th is blocked
  const fifth = await request(app).post('/api/signup').send({ shopName: 'Last Shop', phone: '9876500003', password: 'Lastshop@1' });
  assert.equal(fifth.status, 201);
  const sixth = await request(app).post('/api/signup').send({ shopName: 'Late Shop', phone: '9876500004', password: 'Lateshop@1' });
  assert.equal(sixth.status, 429);
});

test('/api/me needs login', async () => {
  assert.equal((await request(app).get('/api/me')).status, 401);
});

test('stock confirm: same list, new date on the public file', async () => {
  const before = readCdnFile('nishant026-stock.json');
  await new Promise((resolve) => setTimeout(resolve, 5));

  const res = await owner.post('/api/stock/confirm');
  assert.equal(res.status, 200);
  assert.equal(res.body.published, true);

  const after = readCdnFile('nishant026-stock.json');
  assert.notEqual(after.updatedAt, before.updatedAt);
  assert.deepEqual(after.medicines, before.medicines);
});

test('insights: admin key needed', async () => {
  assert.equal((await request(app).get('/api/insights')).status, 401);
  assert.equal((await request(app).get('/api/insights').set({ 'x-admin-key': 'wrong' })).status, 401);
});

test('insights: totals, charts and no private fields', async () => {
  const res = await request(app).get('/api/insights').set(ADMIN);
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');

  const { totals, funnel, signupsByWeek, cities, topMedicines } = res.body;
  assert.ok(totals.shops >= 1);
  assert.ok(totals.live >= 1);
  assert.ok(totals.medicines >= 1);
  assert.equal(funnel[0].count, totals.shops);
  assert.equal(signupsByWeek.length, 12);
  assert.ok(cities.length >= 1);
  assert.ok(topMedicines.length >= 1);

  const text = JSON.stringify(res.body);
  assert.ok(!text.includes('password'));
  assert.ok(!text.includes('9876500'), 'no phone numbers');
});

test('/insight page is served and not indexed', async () => {
  const res = await request(app).get('/insight');
  assert.equal(res.status, 200);
  assert.match(res.text, /insight/);
  assert.equal(res.headers['x-robots-tag'], 'noindex, nofollow');
});
