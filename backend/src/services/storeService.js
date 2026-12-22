const storeModel = require('../models/storeModel');
const qrService = require('./qrService');
const { hashPassword } = require('../utils/password');
const { makeStoreId } = require('../utils/storeId');
const AppError = require('../utils/AppError');
const { now } = require('../utils/time');

function isTakenError(err) {
  return err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY';
}

// store is saved even if the qr fails, GET /api/qr makes it later
async function makeQr(storeId) {
  try {
    await qrService.createQr(storeId);
    return true;
  } catch (err) {
    console.error(`QR for ${storeId} failed: ${err.message}`);
    return false;
  }
}

async function finishNewStore(storeId) {
  const qrReady = await makeQr(storeId);
  const { qr, link } = qrService.getQrUrls(storeId);
  return { storeId, link, qr, qrReady };
}

// admin: chosen id
async function createStore(storeId, password) {
  if (storeModel.exists(storeId)) {
    throw new AppError(409, 'This store ID is already taken');
  }

  const passwordHash = await hashPassword(password);

  try {
    storeModel.createStore(storeId, passwordHash, now());
  } catch (err) {
    // two requests with the same id at the same time
    if (isTakenError(err)) {
      throw new AppError(409, 'This store ID is already taken');
    }
    throw err;
  }

  return finishNewStore(storeId);
}

// shop owner: we pick a free id from the shop name
async function signup(shopName, phone, password) {
  const passwordHash = await hashPassword(password);
  const time = now();

  // 3 digits first, longer numbers if the name is very common
  const tries = [3, 3, 3, 4, 4, 5];

  for (const digits of tries) {
    const storeId = makeStoreId(shopName, digits);
    if (storeModel.exists(storeId)) {
      continue;
    }

    try {
      storeModel.createStore(storeId, passwordHash, time, shopName, phone);
    } catch (err) {
      if (isTakenError(err)) {
        continue;
      }
      throw err;
    }

    return finishNewStore(storeId);
  }

  throw new AppError(503, 'Could not make a shop ID. Please try again.');
}

function getAccount(storeId) {
  const row = storeModel.getAccount(storeId);

  // token is fine but the store was deleted
  if (!row) {
    throw new AppError(401, 'Please log in again');
  }

  const { link, qr } = qrService.getQrUrls(storeId);

  return {
    storeId,
    link,
    qr,
    name: row.name_en || row.signup_name || storeId,
    hasDetails: row.name_en !== null,
    signup: { name: row.signup_name, phone: row.phone },
    medicineCount: row.medicine_count,
    stockUpdatedAt: row.stock_updated_at,
    needsPublish: {
      details: row.details_needs_publish === 1,
      stock: row.stock_needs_publish === 1,
    },
  };
}

function findStuckStores() {
  return storeModel.findStuckStores().map((row) => ({
    storeId: row.store_id,
    details: row.details_needs_publish === 1,
    stock: row.stock_needs_publish === 1,
  }));
}

module.exports = { createStore, signup, getAccount, findStuckStores };
