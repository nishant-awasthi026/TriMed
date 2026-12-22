const db = require('../utils/db');
const medicineModel = require('../models/medicineModel');
const storeModel = require('../models/storeModel');
const publishService = require('./publishService');
const AppError = require('../utils/AppError');
const { now } = require('../utils/time');

function getStock(storeId) {
  const info = storeModel.getStockInfo(storeId);

  return {
    medicines: medicineModel.listByStore(storeId),
    updatedAt: info.stock_updated_at,
    needsPublish: info.stock_needs_publish === 1,
  };
}

function isDuplicateName(err) {
  return err.code === 'SQLITE_CONSTRAINT_UNIQUE';
}

// All changes in one transaction: if any step fails, nothing is saved.
function saveChanges(storeId, changes, time) {
  const saveAll = db.transaction(() => {
    for (const medicine of changes.added) {
      try {
        medicineModel.insert(storeId, medicine, time);
      } catch (err) {
        if (isDuplicateName(err)) {
          throw new AppError(409, `"${medicine.name}" is already in your list`);
        }
        throw err;
      }
    }

    for (const medicine of changes.updated) {
      let changedRows;
      try {
        changedRows = medicineModel.update(storeId, medicine, time);
      } catch (err) {
        if (isDuplicateName(err)) {
          throw new AppError(409, `"${medicine.name}" is already in your list`);
        }
        throw err;
      }

      // 0 rows = this id belongs to another store (or does not exist)
      if (changedRows === 0) {
        throw new AppError(404, `Medicine ${medicine.id} is not in your store. Nothing was changed.`);
      }
    }

    if (changes.removed.length > 0) {
      const removedRows = medicineModel.removeMany(storeId, changes.removed);
      if (removedRows !== changes.removed.length) {
        throw new AppError(404, 'Some medicines are not in your store. Nothing was changed.');
      }
    }

    storeModel.markStockChanged(storeId, time);
  });

  saveAll();
}

async function applyChanges(storeId, changes) {
  const time = now();
  saveChanges(storeId, changes, time);

  const published = await publishService.publish(storeId, 'stock');

  return {
    message: published ? 'updated' : 'Saved. Website not updated yet.',
    published,
    updatedAt: time,
    medicines: medicineModel.listByStore(storeId), // fresh list with the new ids
  };
}

// "nothing changed this week": new date on the website, same list
async function confirmStock(storeId) {
  const time = now();
  storeModel.markStockChanged(storeId, time);

  const published = await publishService.publish(storeId, 'stock');

  return {
    message: published ? 'confirmed' : 'Saved. Website not updated yet.',
    published,
    updatedAt: time,
  };
}

module.exports = { getStock, applyChanges, confirmStock };
