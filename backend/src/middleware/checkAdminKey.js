const crypto = require('crypto');
const config = require('../config/config');
const AppError = require('../utils/AppError');

// only you (the owner of the platform) know ADMIN_KEY
function checkAdminKey(req, res, next) {
  const given = Buffer.from(req.get('x-admin-key') || '');
  const expected = Buffer.from(config.adminKey);

  // timingSafeEqual: compare time does not leak how many characters matched
  const sameLength = given.length === expected.length;
  if (!sameLength || !crypto.timingSafeEqual(given, expected)) {
    return next(new AppError(401, 'Not allowed'));
  }

  next();
}

module.exports = checkAdminKey;
