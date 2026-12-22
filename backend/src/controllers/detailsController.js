const detailsService = require('../services/detailsService');

function getDetails(req, res) {
  const result = detailsService.getDetails(req.user.storeId);
  res.json(result);
}

async function saveDetails(req, res) {
  const result = await detailsService.saveDetails(req.user.storeId, req.body);
  res.json(result);
}

module.exports = { getDetails, saveDetails };
