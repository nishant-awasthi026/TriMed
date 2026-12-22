const express = require('express');
const stockController = require('../controllers/stockController');
const checkLogin = require('../middleware/checkLogin');
const validate = require('../middleware/validate');
const { stockChangesSchema } = require('../validators/stockValidator');

const router = express.Router();

// tab 2
router.get('/stock', checkLogin, stockController.getStock);
router.post('/stock/changes', checkLogin, validate(stockChangesSchema), stockController.applyChanges);
router.post('/stock/confirm', checkLogin, stockController.confirmStock);

module.exports = router;
