const db = require('../utils/db');

// every query has store_id in the WHERE, so a store can only touch its own rows

const listQuery = db.prepare(`
  SELECT id, name, generic, maker, status, qty
  FROM medicines
  WHERE store_id = ?
  ORDER BY name
`);

const insertQuery = db.prepare(`
  INSERT INTO medicines (store_id, name, generic, maker, status, qty, updated_at)
  VALUES (@storeId, @name, @generic, @maker, @status, @qty, @time)
`);

const updateQuery = db.prepare(`
  UPDATE medicines SET
    name = @name,
    generic = @generic,
    maker = @maker,
    status = @status,
    qty = @qty,
    updated_at = @time
  WHERE id = @id AND store_id = @storeId
`);

// ids come in as a json array, so one query deletes them all
const removeQuery = db.prepare(`
  DELETE FROM medicines
  WHERE store_id = ? AND id IN (SELECT value FROM json_each(?))
`);

function listByStore(storeId) {
  return listQuery.all(storeId);
}

function insert(storeId, medicine, time) {
  insertQuery.run({
    storeId,
    time,
    name: medicine.name,
    generic: medicine.generic,
    maker: medicine.maker,
    status: medicine.status,
    qty: medicine.qty,
  });
}

// returns how many rows changed (0 = not this store's medicine)
function update(storeId, medicine, time) {
  const result = updateQuery.run({
    storeId,
    time,
    id: medicine.id,
    name: medicine.name,
    generic: medicine.generic,
    maker: medicine.maker,
    status: medicine.status,
    qty: medicine.qty,
  });
  return result.changes;
}

function removeMany(storeId, ids) {
  const result = removeQuery.run(storeId, JSON.stringify(ids));
  return result.changes;
}

module.exports = { listByStore, insert, update, removeMany };
