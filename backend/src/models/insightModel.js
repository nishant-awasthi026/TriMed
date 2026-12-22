const db = require('../utils/db');

// one row per shop with only what the insight page needs
// (no password hash, no phone number, no address)
const shopsQuery = db.prepare(`
  SELECT s.store_id, s.name_en, s.name_hi, s.city, s.pincode,
         s.created_at, s.stock_updated_at,
         s.pharmacist_photo_v, s.storefront_photo_v,
         s.map_url, s.whatsapp, s.email, s.landmark_en, s.rating_score,
         s.details_needs_publish, s.stock_needs_publish,
         COALESCE(m.total, 0) AS medicines
  FROM stores s
  LEFT JOIN (
    SELECT store_id, COUNT(*) AS total FROM medicines GROUP BY store_id
  ) m ON m.store_id = s.store_id
`);

// in / low / out across every shop
const stockMixQuery = db.prepare(`
  SELECT status, COUNT(*) AS total
  FROM medicines
  GROUP BY status
`);

// the name column is NOCASE, so "dolo 650" and "Dolo 650" count as one
const topMedicinesQuery = db.prepare(`
  SELECT name, COUNT(*) AS shops
  FROM medicines
  GROUP BY name
  ORDER BY shops DESC, name
  LIMIT ?
`);

function listShops() {
  return shopsQuery.all();
}

function getStockMix() {
  return stockMixQuery.all();
}

function getTopMedicines(limit) {
  return topMedicinesQuery.all(limit);
}

module.exports = { listShops, getStockMix, getTopMedicines };
