const storeModel = require('../models/storeModel');
const { checkPassword } = require('../utils/password');
const { createToken } = require('../utils/token');
const AppError = require('../utils/AppError');

async function login(storeId, password) {
  const store = storeModel.findForLogin(storeId);

  // always run the compare, even for a wrong id, so the time is the same
  const passwordOk = await checkPassword(password, store ? store.password_hash : null);

  if (!store || !passwordOk) {
    // same message for both, so nobody can find out which ids exist
    throw new AppError(401, 'Wrong store ID or password');
  }

  return createToken(storeId);
}

module.exports = { login };
