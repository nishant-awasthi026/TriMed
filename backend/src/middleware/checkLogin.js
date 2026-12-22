const { readToken } = require('../utils/token');
const AppError = require('../utils/AppError');

// The only place a store id comes from: the signed JWT.
// Never from req.body or the url.
function checkLogin(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    return next(new AppError(401, 'Please log in again'));
  }

  try {
    const payload = readToken(token);
    req.user = { storeId: payload.storeId };
    next();
  } catch (err) {
    next(new AppError(401, 'Please log in again'));
  }
}

module.exports = checkLogin;
