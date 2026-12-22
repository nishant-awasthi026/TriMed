const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const AppError = require('../utils/AppError');

// 5 wrong passwords in 15 minutes per (ip + store id), then wait.
// Correct logins are not counted.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const storeId = String((req.body && req.body.storeId) || '').toLowerCase();
    return ipKeyGenerator(req.ip) + ':' + storeId;
  },
  handler: (req, res, next) => {
    next(new AppError(429, 'Too many tries. Wait 15 minutes.'));
  },
});

module.exports = loginLimiter;
