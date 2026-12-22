const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const AppError = require('../utils/AppError');

// 5 new shops per hour from one ip, stops bots filling the db
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  handler: (req, res, next) => {
    next(new AppError(429, 'Too many sign ups from this network. Try again in an hour.'));
  },
});

module.exports = signupLimiter;
