const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const optionalAuth = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const User = require('../models/User');
      const user = await User.findById(decoded.id).select('-passwordHash');
      if (user && user.status === 'active') req.user = user;
    } catch {
      // Ignore invalid optional tokens on public endpoints.
    }
  }
  next();
};

module.exports = optionalAuth;
