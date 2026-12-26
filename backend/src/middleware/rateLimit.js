const rateLimit = require('express-rate-limit');

const shouldRateLimit = process.env.NODE_ENV !== 'test';

let authLimiter;
if (shouldRateLimit) {
  authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { success: false, message: 'Too many attempts' },
  });
} else {
  authLimiter = (req, res, next) => next();
}

module.exports = { authLimiter };
