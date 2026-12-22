const bcrypt = require('bcryptjs');

const ROUNDS = 10;

// used when the store id does not exist, so login takes the same time
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', ROUNDS);

function hashPassword(password) {
  return bcrypt.hash(password, ROUNDS);
}

function checkPassword(password, hash) {
  return bcrypt.compare(password, hash || DUMMY_HASH);
}

module.exports = { hashPassword, checkPassword };
