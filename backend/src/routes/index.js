const express = require('express');
const authRoutes = require('./authRoutes');
const detailsRoutes = require('./detailsRoutes');
const stockRoutes = require('./stockRoutes');
const qrRoutes = require('./qrRoutes');
const storeRoutes = require('./storeRoutes');
const insightRoutes = require('./insightRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ ok: true });
});

router.use(authRoutes);
router.use(detailsRoutes);
router.use(stockRoutes);
router.use(qrRoutes);
router.use(storeRoutes);
router.use(insightRoutes);

module.exports = router;
