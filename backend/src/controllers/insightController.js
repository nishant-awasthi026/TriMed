const insightService = require('../services/insightService');

// numbers for the /insight page (platform owner only)
function getInsights(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(insightService.getInsights());
}

module.exports = { getInsights };
