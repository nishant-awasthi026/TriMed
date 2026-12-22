const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const AppError = require('../utils/AppError');

// 10 wrong admin keys in 15 minutes per ip, then wait.
// Requests with the right key are not counted.
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  handler: (req, res, next) => {
    next(new AppError(429, 'Too many tries. Wait 15 minutes.'));
  },
});

module.exports = adminLimiter;
