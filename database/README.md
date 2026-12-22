# Database

SQLite. One file, no database server to run. The backend opens it and runs `schema.sql` on start.

```
database/
|-- schema.sql                 tables + indexes
|-- data/                      the database file lives here (not in git)
|-- performance/
    |-- benchmark.js           measures every query with and without indexes
    |-- results.md             latest benchmark output
```

## Tables

**stores**: one row per shop. Login, tab 1 details, photo versions and publish state.

**medicines**: one row per medicine per shop. `store_id` points to `stores`, and deleting a store deletes its medicines (`ON DELETE CASCADE`).

| Column | Why it is like this |
|---|---|
| `stores.store_id` TEXT PRIMARY KEY | The id is in the URL (`/nishant026`) and in the JWT, so it is the natural key |
| `stores.password_hash` | bcrypt hash, never the password |
| `stores.phone`, `whatsapp` | Only 10 digits. `+91` and spacing are added when the file is built |
| `stores.hours` | JSON text, 7 entries, Sunday first, same shape the website uses |
| `stores.*_photo_v` | Upload time. Goes into the photo URL as `?v=` so the CDN can cache photos for a year |
| `stores.details_needs_publish`, `stock_needs_publish` | 1 = saved in the database, CDN file not updated yet |
| `medicines.name` COLLATE NOCASE | "Dolo 650" and "dolo 650" count as the same medicine |
| `medicines.status` CHECK | Only `in`, `low`, `out` can be saved |
| `medicines.qty` | Private. Never written to the public stock file |

## Indexes

Every query the backend runs was checked with `EXPLAIN QUERY PLAN`. Only two indexes were needed.

### 1. `idx_medicines_store_name` on `medicines (store_id, name)`, UNIQUE

One index, four jobs:

1. Blocks the same medicine name twice in one store (unique).
2. Finds one store's medicines without reading the other stores' rows (`store_id` first).
3. Returns them already sorted by name, so SQLite does not sort them again (`name` second).
4. Lets `ON DELETE CASCADE` find a store's medicines fast. SQLite does not index foreign keys on its own.

### 2. `idx_stores_needs_publish` on `stores (store_id)`, partial

```sql
WHERE details_needs_publish = 1 OR stock_needs_publish = 1
```

A partial index only holds the rows that match the WHERE, so it only contains the stuck shops. It stays tiny even with thousands of shops. The admin query must use the same WHERE for SQLite to pick it.

### Indexes not added, and why

| Idea | Why not |
|---|---|
| Index on `stores.store_id` | The primary key already has one (`sqlite_autoindex_stores_1`) |
| Separate index on `medicines.store_id` | Index 1 starts with `store_id`, so it already covers it |
| Index for update/delete by `id` | `id` is `INTEGER PRIMARY KEY`, the fastest lookup in SQLite |
| Covering index `(store_id, name, status, generic, maker)` | Tested: 0.206 ms down to 0.142 ms, but it copies almost the whole table into the index and slows every write. Not worth 0.06 ms |
| `WITHOUT ROWID` for `stores` | Only helps small rows. A store row has about 30 columns |

## Measurements

From `performance/results.md`. 2,000 stores and 500,000 medicines, average of 200 runs per query.

| Query | Without indexes | With indexes | Faster by |
|---|---|---|---|
| Login: find store by id | 0.006 ms | 0.005 ms | 1.1x (primary key) |
| Tab 2: list a store's medicines | 47.19 ms | 0.275 ms | 172x |
| Build stock.json (one query) | 48.02 ms | 0.207 ms | 232x |
| Add medicine: duplicate name check | 47.53 ms | 0.009 ms | 5,102x |
| Update one medicine (id + store check) | 0.017 ms | 0.017 ms | 1.0x (primary key) |
| Admin: stores with a stuck file | 0.140 ms | 0.040 ms | 3.5x |

### What the query plans show

**List a store's medicines**

```
Without: SCAN medicines | USE TEMP B-TREE FOR ORDER BY
With:    SEARCH medicines USING INDEX idx_medicines_store_name (store_id=?)
```

- `SCAN` = read all 500,000 rows to find 250. `USE TEMP B-TREE` = then sort them.
- `SEARCH ... USING INDEX` = jump straight to this store's rows, already in name order. No sort step.

**Duplicate name check**

```
Without: SCAN medicines
With:    SEARCH medicines USING COVERING INDEX idx_medicines_store_name (store_id=? AND name=?)
```

`COVERING INDEX` means the answer is fully inside the index and the table is never read. That is why it is 5,000x faster.

**Build stock.json**

```
Without: ... CO-ROUTINE m | SCAN medicines | USE TEMP B-TREE FOR ORDER BY | SCAN m
With:    ... CO-ROUTINE m | SEARCH medicines USING INDEX idx_medicines_store_name (store_id=?) | SCAN m
```

Same win as the list query, inside the subquery. Note: the subquery is wrapped in `json(...)`. Without it SQLite puts the medicine list into the file as one long string instead of a JSON list (the backend tests caught this).

**Stuck stores**

```
Without: SCAN stores
With:    SCAN stores USING INDEX idx_stores_needs_publish
```

It still says SCAN, but it scans the partial index, which only holds about 100 stuck rows instead of 2,000 stores.

**Honest note:** login and update were already fast because they use primary keys. The gain at 2,000 stores is small for the stuck-store query. It grows with the number of shops.

## SQLite settings (set in the backend's `src/utils/db.js`)

| Setting | Why |
|---|---|
| `journal_mode = WAL` | Readers do not block the writer, so the admin panel stays fast while saving |
| `synchronous = NORMAL` | Safe with WAL and much faster writes than the default `FULL` |
| `foreign_keys = ON` | SQLite ignores foreign keys unless this is turned on for every connection |
| `busy_timeout = 5000` | Wait up to 5 s for a lock instead of failing at once |
| `optimize` on shutdown | Updates the planner's statistics so it keeps choosing the right index |

## Run the benchmark yourself

```
cd database
node performance/benchmark.js
```

Needs Node 22.13 or newer (uses Node's built-in `node:sqlite`). Takes about 30 seconds. Results go to `performance/results.md`.
