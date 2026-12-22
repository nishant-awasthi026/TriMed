const express = require('express');
const detailsController = require('../controllers/detailsController');
const photoController = require('../controllers/photoController');
const checkLogin = require('../middleware/checkLogin');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { detailsSchema } = require('../validators/detailsValidator');

const router = express.Router();

// tab 1
router.get('/details', checkLogin, detailsController.getDetails);
router.post('/details', checkLogin, validate(detailsSchema), detailsController.saveDetails);
router.post('/photos/:kind', checkLogin, upload.single('photo'), photoController.uploadPhoto);

module.exports = router;
