const express = require('express');
const authController = require('../controllers/authController');
const checkLogin = require('../middleware/checkLogin');
const loginLimiter = require('../middleware/loginLimiter');
const signupLimiter = require('../middleware/signupLimiter');
const validate = require('../middleware/validate');
const { loginSchema, signupSchema } = require('../validators/authValidator');

const router = express.Router();

// bad input is refused first, so only real sign ups count for the limit
router.post('/signup', validate(signupSchema), signupLimiter, authController.signup);
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.post('/logout', checkLogin, authController.logout);
router.get('/me', checkLogin, authController.me);

module.exports = router;
