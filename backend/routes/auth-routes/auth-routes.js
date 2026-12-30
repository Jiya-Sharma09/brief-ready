const express = require('express');
const router = express.Router();
const { authLimiter } = require('../../middleware/ratelimiters');
const { login, register } = require('../../controllers/auth-controller');

router.post('/login', authLimiter, (req, res) => {login(req, res)});
router.post('/register', authLimiter, (req, res) => {register(req, res)});

module.exports = router;