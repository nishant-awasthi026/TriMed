const jwt = require('jsonwebtoken');
const config = require('../config/config');

const TOKEN_LIFE = '21d';
const TOKEN_LIFE_MS = 21 * 24 * 60 * 60 * 1000;

function createToken(storeId) {
  return jwt.sign({ storeId }, config.jwtSecret, { expiresIn: TOKEN_LIFE, algorithm: 'HS256' });
}

// throws if the token is fake or expired
function readToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

module.exports = { createToken, readToken, TOKEN_LIFE_MS };
