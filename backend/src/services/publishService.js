const storeModel = require('../models/storeModel');
const storage = require('./storageService');
const { sleep } = require('../utils/time');

const MAX_TRIES = 3;
const WAIT_BETWEEN_TRIES_MS = 1000;
const UPLOAD_TIME_LIMIT_MS = 5000;

const fileBuilders = {
  details: storeModel.buildDetailsFile,
  stock: storeModel.buildStockFile,
};

// Builds the json file from the database and uploads it to the cdn.
// kind is 'details' or 'stock', always set by our code, never by the client.
// Returns true if the file is live, false if all tries failed.
async function publish(storeId, kind) {
  const { file, savedAt } = fileBuilders[kind](storeId);
  const fileName = `${storeId}-${kind}.json`;

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    try {
      await storage.uploadFile(
        fileName,
        file,
        'application/json',
        'public, max-age=60',
        AbortSignal.timeout(UPLOAD_TIME_LIMIT_MS)
      );
      storeModel.clearNeedsPublish(storeId, kind, savedAt);
      return true;
    } catch (err) {
      console.error(`Upload of ${fileName} failed (try ${attempt} of ${MAX_TRIES}): ${err.message}`);
      if (attempt < MAX_TRIES) {
        await sleep(WAIT_BETWEEN_TRIES_MS);
      }
    }
  }

  return false;
}

// For the retry button: publish whatever is still waiting.
async function publishPending(storeId) {
  const flags = storeModel.getPublishFlags(storeId);
  const result = {};

  if (flags.details_needs_publish === 1) {
    result.details = await publish(storeId, 'details');
  }
  if (flags.stock_needs_publish === 1) {
    result.stock = await publish(storeId, 'stock');
  }

  return result;
}

module.exports = { publish, publishPending };
