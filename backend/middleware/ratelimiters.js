const rateLimit = require('express-rate-limit');

// Limit each IP to 100 requests per 15 minutes (General API)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: 'Too many requests from this IP, please try again after 15 minutes',
});

// Stricter limit for Auth endpoints (5 requests per 15 mins) to prevent brute force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5, 
  message: 'Too many login attempts, please try again after 15 minutes',
});

module.exports = { generalLimiter, authLimiter };