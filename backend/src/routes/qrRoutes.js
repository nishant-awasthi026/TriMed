const express = require('express');
const qrController = require('../controllers/qrController');
const publishController = require('../controllers/publishController');
const checkLogin = require('../middleware/checkLogin');

const router = express.Router();

// tab 3
router.get('/qr', checkLogin, qrController.getQr);

// retry button, shown when a file is not updated yet
router.post('/publish', checkLogin, publishController.publishPending);

module.exports = router;
