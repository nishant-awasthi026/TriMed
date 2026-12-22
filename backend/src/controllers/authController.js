const config = require('../config/config');
const authService = require('../services/authService');
const storeService = require('../services/storeService');
const { createToken, TOKEN_LIFE_MS } = require('../utils/token');

// HttpOnly: page scripts cannot read it. SameSite strict: other sites cannot send it.
const cookieOptions = {
  httpOnly: true,
  secure: config.isProduction,
  sameSite: 'strict',
  path: '/',
};

function setLoginCookie(res, token) {
  res.cookie('token', token, { ...cookieOptions, maxAge: TOKEN_LIFE_MS });
}

async function login(req, res) {
  const { storeId, password } = req.body;
  const token = await authService.login(storeId, password);

  setLoginCookie(res, token);
  res.json({ ok: true, storeId });
}

// new shop: make it and log in at once
async function signup(req, res) {
  const { shopName, phone, password } = req.body;
  const result = await storeService.signup(shopName, phone, password);

  setLoginCookie(res, createToken(result.storeId));
  res.status(201).json(result);
}

function me(req, res) {
  const result = storeService.getAccount(req.user.storeId);
  res.json(result);
}

function logout(req, res) {
  res.clearCookie('token', cookieOptions);
  res.json({ ok: true });
}

module.exports = { login, signup, me, logout };
