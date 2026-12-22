const express = require('express');
const storeController = require('../controllers/storeController');
const adminLimiter = require('../middleware/adminLimiter');
const checkAdminKey = require('../middleware/checkAdminKey');
const validate = require('../middleware/validate');
const { createStoreSchema } = require('../validators/authValidator');

const router = express.Router();

// admin only (x-admin-key header)
router.post('/stores', adminLimiter, checkAdminKey, validate(createStoreSchema), storeController.createStore);
router.get('/stores/stuck', adminLimiter, checkAdminKey, storeController.getStuckStores);

module.exports = router;
