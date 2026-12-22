// Index benchmark: same data, with and without indexes.
// Run: node performance/benchmark.js   (from the database folder)
// Uses node's built in sqlite, so no npm install needed.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const STORE_COUNT = 2000;
const MEDICINES_PER_STORE = 250;
const BRAND_POOL = 3000;
const STUCK_PERCENT = 5;
const RUNS = 200;

const schemaPath = path.join(__dirname, '..', 'schema.sql');
const resultsPath = path.join(__dirname, 'results.md');

// ---------- setup ----------

function openDb(fileName, withIndexes) {
  const file = path.join(os.tmpdir(), fileName);
  removeDbFiles(file);

  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = NORMAL');
  db.exec('PRAGMA foreign_keys = ON');

  let schema = fs.readFileSync(schemaPath, 'utf8');
  if (!withIndexes) {
    // keep only the tables, drop the index part
    schema = schema.split('-- Indexes')[0];
  }
  db.exec(schema);

  return { db, file };
}

function removeDbFiles(file) {
  for (const ending of ['', '-wal', '-shm']) {
    fs.rmSync(file + ending, { force: true });
  }
}

function storeIdOf(number) {
  return 'store' + String(number).padStart(4, '0');
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function seed(db) {
  const now = new Date().toISOString();
  const brands = [];
  for (let i = 1; i <= BRAND_POOL; i++) {
    brands.push('Brand ' + i + ' Tablet');
  }

  const addStore = db.prepare(`
    INSERT INTO stores (store_id, password_hash, name_en, phone, stock_updated_at,
                        stock_needs_publish, created_at)
    VALUES (?, 'hash', ?, '9839045120', ?, ?, ?)
  `);
  const addMedicine = db.prepare(`
    INSERT INTO medicines (store_id, name, generic, maker, status, qty, updated_at)
    VALUES (?, ?, 'Paracetamol IP 650 mg', 'Micro Labs Ltd', ?, ?, ?)
  `);
  const statuses = ['in', 'in', 'in', 'low', 'out'];

  db.exec('BEGIN');
  for (let s = 1; s <= STORE_COUNT; s++) {
    const storeId = storeIdOf(s);
    const stuck = Math.random() * 100 < STUCK_PERCENT ? 1 : 0;
    addStore.run(storeId, 'Shop ' + s, now, stuck, now);

    const picked = shuffle(brands.slice()).slice(0, MEDICINES_PER_STORE);
    for (const name of picked) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      addMedicine.run(storeId, name, status, Math.floor(Math.random() * 20), now);
    }
  }
  db.exec('COMMIT');

  // give the query planner real row counts
  db.exec('ANALYZE');
}

// ---------- queries we measure (same SQL the backend runs) ----------

function randomStoreId() {
  return storeIdOf(1 + Math.floor(Math.random() * STORE_COUNT));
}

const queries = [
  {
    name: 'Login: find store by id',
    sql: 'SELECT store_id, password_hash FROM stores WHERE store_id = ?',
    params: () => [randomStoreId()],
  },
  {
    name: 'Tab 2: list a store\'s medicines',
    sql: 'SELECT id, name, generic, maker, status, qty FROM medicines WHERE store_id = ? ORDER BY name',
    params: () => [randomStoreId()],
  },
  {
    name: 'Build stock.json (one query)',
    sql: `SELECT json_object(
            'updatedAt', s.stock_updated_at,
            'medicines', json((
              SELECT json_group_array(json_object('brand', m.name, 'generic', m.generic,
                                                  'status', m.status, 'mfr', m.maker))
              FROM (SELECT name, generic, status, maker FROM medicines
                    WHERE store_id = s.store_id ORDER BY name) AS m
            ))
          ) AS file
          FROM stores AS s
          WHERE s.store_id = ?`,
    params: () => [randomStoreId()],
  },
  {
    name: 'Add medicine: duplicate name check',
    sql: 'SELECT 1 FROM medicines WHERE store_id = ? AND name = ?',
    params: () => [randomStoreId(), 'Brand ' + (1 + Math.floor(Math.random() * BRAND_POOL)) + ' Tablet'],
  },
  {
    name: 'Update one medicine (id + store check)',
    sql: 'UPDATE medicines SET status = \'low\' WHERE id = ? AND store_id = ?',
    params: (sample) => sample(),
    write: true,
  },
  {
    name: 'Admin: stores with a stuck file',
    sql: 'SELECT store_id FROM stores WHERE details_needs_publish = 1 OR stock_needs_publish = 1',
    params: () => [],
  },
];

// ---------- measuring ----------

function queryPlan(db, query, sample) {
  const rows = db.prepare('EXPLAIN QUERY PLAN ' + query.sql).all(...query.params(sample));
  return rows.map((row) => row.detail).join(' | ');
}

function averageMs(db, query, sample) {
  const statement = db.prepare(query.sql);
  const run = (params) => (query.write ? statement.run(...params) : statement.all(...params));

  // warm up the cache first
  for (let i = 0; i < 10; i++) run(query.params(sample));

  let total = 0;
  for (let i = 0; i < RUNS; i++) {
    const params = query.params(sample);
    const start = performance.now();
    run(params);
    total += performance.now() - start;
  }
  return total / RUNS;
}

function makeSampler(db) {
  // random real (id, store_id) pairs for the update query
  const rows = db.prepare('SELECT id, store_id FROM medicines ORDER BY random() LIMIT 1000').all();
  return () => {
    const row = rows[Math.floor(Math.random() * rows.length)];
    return [row.id, row.store_id];
  };
}

function formatMs(ms) {
  return ms < 1 ? ms.toFixed(3) + ' ms' : ms.toFixed(2) + ' ms';
}

// ---------- main ----------

function main() {
  console.log(`Seeding ${STORE_COUNT} stores x ${MEDICINES_PER_STORE} medicines into two databases...`);

  const before = openDb('medsite-bench-before.db', false);
  const after = openDb('medsite-bench-after.db', true);
  seed(before.db);
  seed(after.db);

  const sampleBefore = makeSampler(before.db);
  const sampleAfter = makeSampler(after.db);

  const results = [];
  for (const query of queries) {
    const row = {
      name: query.name,
      beforeMs: averageMs(before.db, query, sampleBefore),
      afterMs: averageMs(after.db, query, sampleAfter),
      beforePlan: queryPlan(before.db, query, sampleBefore),
      afterPlan: queryPlan(after.db, query, sampleAfter),
    };
    results.push(row);
    console.log(`${row.name}: ${formatMs(row.beforeMs)} -> ${formatMs(row.afterMs)}`);
  }

  // experiment: covering index for the stock.json query
  const stockQuery = queries[2];
  const withoutCover = averageMs(after.db, stockQuery, sampleAfter);
  after.db.exec('CREATE INDEX idx_cover ON medicines (store_id, name, status, generic, maker)');
  after.db.exec('ANALYZE');
  const withCover = averageMs(after.db, stockQuery, sampleAfter);
  const coverPlan = queryPlan(after.db, stockQuery, sampleAfter);
  after.db.exec('DROP INDEX idx_cover');

  const sqliteVersion = after.db.prepare('SELECT sqlite_version() AS v').get().v;
  before.db.close();
  after.db.close();
  removeDbFiles(before.file);
  removeDbFiles(after.file);

  writeReport(results, { withoutCover, withCover, coverPlan, sqliteVersion });
  console.log('Saved ' + resultsPath);
}

function writeReport(results, extra) {
  const lines = [];
  lines.push('# Benchmark results');
  lines.push('');
  lines.push(`Date: ${new Date().toISOString().slice(0, 10)}  `);
  lines.push(`Data: ${STORE_COUNT} stores, ${STORE_COUNT * MEDICINES_PER_STORE} medicines, ${STUCK_PERCENT}% stuck stores  `);
  lines.push(`SQLite ${extra.sqliteVersion}, Node ${process.version}, average of ${RUNS} runs each`);
  lines.push('');
  lines.push('| Query | Without indexes | With indexes | Faster by |');
  lines.push('|---|---|---|---|');
  for (const r of results) {
    const times = r.beforeMs / r.afterMs;
    lines.push(`| ${r.name} | ${formatMs(r.beforeMs)} | ${formatMs(r.afterMs)} | ${times.toFixed(1)}x |`);
  }
  lines.push('');
  lines.push('## Query plans (EXPLAIN QUERY PLAN)');
  lines.push('');
  for (const r of results) {
    lines.push(`**${r.name}**`);
    lines.push('');
    lines.push('- Without indexes: `' + r.beforePlan + '`');
    lines.push('- With indexes: `' + r.afterPlan + '`');
    lines.push('');
  }
  lines.push('## Experiment: covering index for stock.json');
  lines.push('');
  lines.push('Extra index `(store_id, name, status, generic, maker)` so the query never reads the table.');
  lines.push('');
  lines.push(`- With our indexes only: ${formatMs(extra.withoutCover)}`);
  lines.push(`- With the covering index: ${formatMs(extra.withCover)}`);
  lines.push('- Plan: `' + extra.coverPlan + '`');
  lines.push('');

  fs.writeFileSync(resultsPath, lines.join('\n'));
}

main();
