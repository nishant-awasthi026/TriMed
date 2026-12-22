-- Medical shop websites: database schema (SQLite)
-- Run on every server start. Safe to run again (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS stores (
  store_id               TEXT PRIMARY KEY,
  password_hash          TEXT NOT NULL,
  signup_name            TEXT,     -- shop name typed at sign up, fills the form later

  -- tab 1: licence and shop details
  name_en                TEXT,
  name_hi                TEXT,
  licence_no             TEXT,
  licence_holder_en      TEXT,
  licence_holder_hi      TEXT,
  address_en             TEXT,
  address_hi             TEXT,
  area_en                TEXT,
  area_hi                TEXT,
  landmark_en            TEXT,
  landmark_hi            TEXT,
  city                   TEXT,
  pincode                TEXT,
  pharmacist_name_en     TEXT,
  pharmacist_name_hi     TEXT,
  pharmacist_reg_no      TEXT,
  phone                  TEXT,     -- 10 digits, without +91
  whatsapp               TEXT,     -- 10 digits, without 91
  email                  TEXT,
  map_url                TEXT,
  rating_score           REAL,
  rating_reviews         INTEGER,
  hours                  TEXT,     -- json, 7 days, sunday first
  emergency_until        TEXT,     -- HH:MM

  -- photo version = upload time in ms, used as ?v= in the url
  pharmacist_photo_v     INTEGER,
  storefront_photo_v     INTEGER,
  qr_created_at          TEXT,

  -- publish state (1 = saved in db, file on cdn not updated yet)
  details_updated_at     TEXT,
  stock_updated_at       TEXT,
  details_needs_publish  INTEGER NOT NULL DEFAULT 0 CHECK (details_needs_publish IN (0, 1)),
  stock_needs_publish    INTEGER NOT NULL DEFAULT 0 CHECK (stock_needs_publish IN (0, 1)),

  created_at             TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medicines (
  id          INTEGER PRIMARY KEY,
  store_id    TEXT NOT NULL REFERENCES stores (store_id) ON DELETE CASCADE,
  name        TEXT NOT NULL COLLATE NOCASE,
  generic     TEXT,
  maker       TEXT,
  status      TEXT NOT NULL CHECK (status IN ('in', 'low', 'out')),
  qty         INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  updated_at  TEXT NOT NULL
);

-- Indexes (see README.md for the measurements)

-- 1. one name per store + list a store's medicines sorted by name
--    also used by ON DELETE CASCADE to find a store's medicines
CREATE UNIQUE INDEX IF NOT EXISTS idx_medicines_store_name
  ON medicines (store_id, name);

-- 2. shops whose website file is not updated yet (admin check)
--    partial index: holds only the stuck shops, so it stays tiny
CREATE INDEX IF NOT EXISTS idx_stores_needs_publish
  ON stores (store_id)
  WHERE details_needs_publish = 1 OR stock_needs_publish = 1;
