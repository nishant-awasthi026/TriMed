const db = require('../utils/db');
const config = require('../config/config');

// ---------- login and create ----------

const insertStoreQuery = db.prepare(`
  INSERT INTO stores (store_id, password_hash, signup_name, phone, created_at)
  VALUES (@storeId, @passwordHash, @signupName, @phone, @time)
`);

const findForLoginQuery = db.prepare(`
  SELECT store_id, password_hash
  FROM stores
  WHERE store_id = ?
`);

// signupName and phone are empty when the admin makes the store
function createStore(storeId, passwordHash, time, signupName = null, phone = null) {
  insertStoreQuery.run({ storeId, passwordHash, signupName, phone, time });
}

// what the dashboard needs when it opens
const getAccountQuery = db.prepare(`
  SELECT s.store_id, s.name_en, s.signup_name, s.phone,
         s.details_needs_publish, s.stock_needs_publish, s.stock_updated_at,
         (SELECT COUNT(*) FROM medicines m WHERE m.store_id = s.store_id) AS medicine_count
  FROM stores s
  WHERE s.store_id = ?
`);

function getAccount(storeId) {
  return getAccountQuery.get(storeId);
}

function findForLogin(storeId) {
  return findForLoginQuery.get(storeId);
}

function exists(storeId) {
  return findForLoginQuery.get(storeId) !== undefined;
}

// ---------- tab 1: details ----------

// every column except password_hash
const getDetailsQuery = db.prepare(`
  SELECT name_en, name_hi, licence_no, licence_holder_en, licence_holder_hi,
         address_en, address_hi, area_en, area_hi, landmark_en, landmark_hi,
         city, pincode, pharmacist_name_en, pharmacist_name_hi, pharmacist_reg_no,
         phone, whatsapp, email, map_url, rating_score, rating_reviews,
         hours, emergency_until, pharmacist_photo_v, storefront_photo_v,
         details_updated_at, details_needs_publish
  FROM stores
  WHERE store_id = ?
`);

const saveDetailsQuery = db.prepare(`
  UPDATE stores SET
    name_en = @nameEn,
    name_hi = @nameHi,
    licence_no = @licenceNo,
    licence_holder_en = @licenceHolderEn,
    licence_holder_hi = @licenceHolderHi,
    address_en = @addressEn,
    address_hi = @addressHi,
    area_en = @areaEn,
    area_hi = @areaHi,
    landmark_en = @landmarkEn,
    landmark_hi = @landmarkHi,
    city = @city,
    pincode = @pincode,
    pharmacist_name_en = @pharmacistNameEn,
    pharmacist_name_hi = @pharmacistNameHi,
    pharmacist_reg_no = @pharmacistRegNo,
    phone = @phone,
    whatsapp = @whatsapp,
    email = @email,
    map_url = @mapUrl,
    rating_score = @ratingScore,
    rating_reviews = @ratingReviews,
    hours = @hours,
    emergency_until = @emergencyUntil,
    details_updated_at = @time,
    details_needs_publish = 1
  WHERE store_id = @storeId
`);

function getDetails(storeId) {
  return getDetailsQuery.get(storeId);
}

function saveDetails(storeId, details, time) {
  saveDetailsQuery.run({
    storeId,
    time,
    nameEn: details.name.en,
    nameHi: details.name.hi,
    licenceNo: details.licenceNo,
    licenceHolderEn: details.licenceHolder.en,
    licenceHolderHi: details.licenceHolder.hi,
    addressEn: details.address.en,
    addressHi: details.address.hi,
    areaEn: details.area.en,
    areaHi: details.area.hi,
    landmarkEn: details.landmark ? details.landmark.en : null,
    landmarkHi: details.landmark ? details.landmark.hi : null,
    city: details.city,
    pincode: details.pincode,
    pharmacistNameEn: details.pharmacist.name.en,
    pharmacistNameHi: details.pharmacist.name.hi,
    pharmacistRegNo: details.pharmacist.regNo,
    phone: details.phone,
    whatsapp: details.whatsapp,
    email: details.email,
    mapUrl: details.mapUrl,
    ratingScore: details.rating ? details.rating.score : null,
    ratingReviews: details.rating ? details.rating.reviews : null,
    hours: JSON.stringify(details.hours),
    emergencyUntil: details.emergencyUntil,
  });
}

// ---------- photos and qr ----------

// mark for publish only if details were submitted before,
// so we never publish a half empty details file
const photoQueries = {
  pharmacist: db.prepare(`
    UPDATE stores SET
      pharmacist_photo_v = @version,
      details_updated_at = @time,
      details_needs_publish = CASE WHEN name_en IS NULL THEN 0 ELSE 1 END
    WHERE store_id = @storeId
  `),
  storefront: db.prepare(`
    UPDATE stores SET
      storefront_photo_v = @version,
      details_updated_at = @time,
      details_needs_publish = CASE WHEN name_en IS NULL THEN 0 ELSE 1 END
    WHERE store_id = @storeId
  `),
};

const qrCreatedQuery = db.prepare('UPDATE stores SET qr_created_at = ? WHERE store_id = ?');
const getQrCreatedQuery = db.prepare('SELECT qr_created_at FROM stores WHERE store_id = ?');

function setPhotoVersion(storeId, kind, version, time) {
  photoQueries[kind].run({ storeId, version, time });
}

function markQrCreated(storeId, time) {
  qrCreatedQuery.run(time, storeId);
}

function getQrCreatedAt(storeId) {
  const row = getQrCreatedQuery.get(storeId);
  return row ? row.qr_created_at : null;
}

// ---------- tab 2: stock ----------

const markStockChangedQuery = db.prepare(`
  UPDATE stores SET stock_updated_at = ?, stock_needs_publish = 1
  WHERE store_id = ?
`);

const getStockInfoQuery = db.prepare(`
  SELECT stock_updated_at, stock_needs_publish
  FROM stores
  WHERE store_id = ?
`);

function markStockChanged(storeId, time) {
  markStockChangedQuery.run(time, storeId);
}

function getStockInfo(storeId) {
  return getStockInfoQuery.get(storeId);
}

// ---------- building the public files (one query each) ----------

const detailsFileQuery = db.prepare(`
  SELECT
    json_object(
      'type', 'retail',
      'url', @siteUrl || '/' || store_id,
      'name', json_object('en', name_en, 'hi', name_hi),
      'licenceNo', licence_no,
      'licenceHolder', json_object('en', licence_holder_en, 'hi', licence_holder_hi),
      'address', json_object('en', address_en, 'hi', address_hi),
      'area', json_object('en', area_en, 'hi', area_hi),
      'landmark', CASE WHEN landmark_en IS NULL THEN NULL
                       ELSE json_object('en', landmark_en, 'hi', landmark_hi) END,
      'city', city,
      'pincode', pincode,
      'pharmacist', json_object(
        'name', json_object('en', pharmacist_name_en, 'hi', pharmacist_name_hi),
        'regNo', pharmacist_reg_no
      ),
      'phone', json_object(
        'display', '+91 ' || substr(phone, 1, 5) || ' ' || substr(phone, 6),
        'dial', '+91' || phone
      ),
      'whatsapp', CASE WHEN whatsapp IS NULL THEN NULL ELSE json_object(
        'display', '+91 ' || substr(whatsapp, 1, 5) || ' ' || substr(whatsapp, 6),
        'dial', '91' || whatsapp
      ) END,
      'email', email,
      'mapUrl', map_url,
      'rating', CASE WHEN rating_score IS NULL THEN NULL ELSE json_object(
        'score', printf('%.1f', rating_score),
        'reviews', rating_reviews
      ) END,
      'hours', json(hours),
      'emergencyUntil', emergency_until,
      'helpline', json_object('display', '1800-180-5533', 'dial', '18001805533'),
      'photos', json_object(
        'pharmacist', CASE WHEN pharmacist_photo_v IS NULL THEN NULL
                           ELSE @cdnUrl || '/' || store_id || '-pharmacist.webp?v=' || pharmacist_photo_v END,
        'storefront', CASE WHEN storefront_photo_v IS NULL THEN NULL
                           ELSE @cdnUrl || '/' || store_id || '-storefront.webp?v=' || storefront_photo_v END
      ),
      'qr', @cdnUrl || '/' || store_id || '-qr.png',
      'updatedAt', details_updated_at
    ) AS file,
    details_updated_at AS savedAt
  FROM stores
  WHERE store_id = @storeId
`);

// only public columns, qty stays private
// json() around the subquery: without it sqlite returns the list as a string
const stockFileQuery = db.prepare(`
  SELECT
    json_object(
      'updatedAt', s.stock_updated_at,
      'medicines', json((
        SELECT json_group_array(
          json_object('brand', m.name, 'generic', m.generic, 'status', m.status, 'mfr', m.maker)
        )
        FROM (
          SELECT name, generic, status, maker
          FROM medicines
          WHERE store_id = s.store_id
          ORDER BY name
        ) AS m
      ))
    ) AS file,
    s.stock_updated_at AS savedAt
  FROM stores AS s
  WHERE s.store_id = ?
`);

function buildDetailsFile(storeId) {
  return detailsFileQuery.get({ storeId, siteUrl: config.siteUrl, cdnUrl: config.cdnUrl });
}

function buildStockFile(storeId) {
  return stockFileQuery.get(storeId);
}

// ---------- publish flags ----------

const getPublishFlagsQuery = db.prepare(`
  SELECT details_needs_publish, stock_needs_publish
  FROM stores
  WHERE store_id = ?
`);

// clear the flag only if nothing newer was saved during the upload
const clearFlagQueries = {
  details: db.prepare(`
    UPDATE stores SET details_needs_publish = 0
    WHERE store_id = ? AND details_updated_at IS ?
  `),
  stock: db.prepare(`
    UPDATE stores SET stock_needs_publish = 0
    WHERE store_id = ? AND stock_updated_at IS ?
  `),
};

// same WHERE as idx_stores_needs_publish, so the partial index is used
const stuckStoresQuery = db.prepare(`
  SELECT store_id, details_needs_publish, stock_needs_publish
  FROM stores
  WHERE details_needs_publish = 1 OR stock_needs_publish = 1
`);

function getPublishFlags(storeId) {
  return getPublishFlagsQuery.get(storeId);
}

function clearNeedsPublish(storeId, kind, savedAt) {
  clearFlagQueries[kind].run(storeId, savedAt);
}

function findStuckStores() {
  return stuckStoresQuery.all();
}

module.exports = {
  createStore,
  getAccount,
  findForLogin,
  exists,
  getDetails,
  saveDetails,
  setPhotoVersion,
  markQrCreated,
  getQrCreatedAt,
  markStockChanged,
  getStockInfo,
  buildDetailsFile,
  buildStockFile,
  getPublishFlags,
  clearNeedsPublish,
  findStuckStores,
};
