const qrService = require('../services/qrService');

async function getQr(req, res) {
  const result = await qrService.getQr(req.user.storeId);
  res.json(result);
}

module.exports = { getQr };
