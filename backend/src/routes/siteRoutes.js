const express = require('express');
const siteController = require('../controllers/siteController');

const router = express.Router();

// landing page
router.get('/', siteController.serveLanding);

// shop owner dashboard, every /admin/... path opens the same app
router.get('/admin{/*rest}', siteController.serveAdmin);

// platform numbers for the owner (the page asks for the admin key)
router.get('/insight', siteController.serveInsight);

// customer website: nishantavasti.in/nishant026
router.get('/:storeId', siteController.serveSite);

module.exports = router;
