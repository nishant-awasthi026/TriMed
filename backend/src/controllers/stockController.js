const stockService = require('../services/stockService');

function getStock(req, res) {
  const result = stockService.getStock(req.user.storeId);
  res.json(result);
}

async function applyChanges(req, res) {
  const result = await stockService.applyChanges(req.user.storeId, req.body);
  res.json(result);
}

async function confirmStock(req, res) {
  const result = await stockService.confirmStock(req.user.storeId);
  res.json(result);
}

module.exports = { getStock, applyChanges, confirmStock };
