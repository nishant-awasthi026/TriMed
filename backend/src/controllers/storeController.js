const storeService = require('../services/storeService');

// onboarding: you create the store, then give the id and password to the owner
async function createStore(req, res) {
  const { storeId, password } = req.body;
  const result = await storeService.createStore(storeId, password);
  res.status(201).json(result);
}

function getStuckStores(req, res) {
  const stores = storeService.findStuckStores();
  res.json({ count: stores.length, stores });
}

module.exports = { createStore, getStuckStores };
