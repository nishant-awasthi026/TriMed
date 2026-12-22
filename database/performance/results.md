# Benchmark results

Date: 2026-12-22  
Data: 2000 stores, 500000 medicines, 5% stuck stores  
SQLite 3.53.0, Node v24.16.0, average of 200 runs each

| Query | Without indexes | With indexes | Faster by |
|---|---|---|---|
| Login: find store by id | 0.006 ms | 0.005 ms | 1.1x |
| Tab 2: list a store's medicines | 47.19 ms | 0.275 ms | 171.8x |
| Build stock.json (one query) | 48.02 ms | 0.207 ms | 232.2x |
| Add medicine: duplicate name check | 47.53 ms | 0.009 ms | 5102.1x |
| Update one medicine (id + store check) | 0.017 ms | 0.017 ms | 1.0x |
| Admin: stores with a stuck file | 0.140 ms | 0.040 ms | 3.5x |

## Query plans (EXPLAIN QUERY PLAN)

**Login: find store by id**

- Without indexes: `SEARCH stores USING INDEX sqlite_autoindex_stores_1 (store_id=?)`
- With indexes: `SEARCH stores USING INDEX sqlite_autoindex_stores_1 (store_id=?)`

**Tab 2: list a store's medicines**

- Without indexes: `SCAN medicines | USE TEMP B-TREE FOR ORDER BY`
- With indexes: `SEARCH medicines USING INDEX idx_medicines_store_name (store_id=?)`

**Build stock.json (one query)**

- Without indexes: `SEARCH s USING INDEX sqlite_autoindex_stores_1 (store_id=?) | CORRELATED SCALAR SUBQUERY 2 | CO-ROUTINE m | SCAN medicines | USE TEMP B-TREE FOR ORDER BY | SCAN m`
- With indexes: `SEARCH s USING INDEX sqlite_autoindex_stores_1 (store_id=?) | CORRELATED SCALAR SUBQUERY 2 | CO-ROUTINE m | SEARCH medicines USING INDEX idx_medicines_store_name (store_id=?) | SCAN m`

**Add medicine: duplicate name check**

- Without indexes: `SCAN medicines`
- With indexes: `SEARCH medicines USING COVERING INDEX idx_medicines_store_name (store_id=? AND name=?)`

**Update one medicine (id + store check)**

- Without indexes: `SEARCH medicines USING INTEGER PRIMARY KEY (rowid=?)`
- With indexes: `SEARCH medicines USING INTEGER PRIMARY KEY (rowid=?)`

**Admin: stores with a stuck file**

- Without indexes: `SCAN stores`
- With indexes: `SCAN stores USING INDEX idx_stores_needs_publish`

## Experiment: covering index for stock.json

Extra index `(store_id, name, status, generic, maker)` so the query never reads the table.

- With our indexes only: 0.206 ms
- With the covering index: 0.142 ms
- Plan: `SEARCH s USING INDEX sqlite_autoindex_stores_1 (store_id=?) | CORRELATED SCALAR SUBQUERY 2 | CO-ROUTINE m | SEARCH medicines USING COVERING INDEX idx_cover (store_id=?) | SCAN m`
