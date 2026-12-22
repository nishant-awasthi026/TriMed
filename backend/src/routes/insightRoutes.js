const express = require('express');
const insightController = require('../controllers/insightController');
const adminLimiter = require('../middleware/adminLimiter');
const checkAdminKey = require('../middleware/checkAdminKey');

const router = express.Router();

// admin only (x-admin-key header)
router.get('/insights', adminLimiter, checkAdminKey, insightController.getInsights);

module.exports = router;
