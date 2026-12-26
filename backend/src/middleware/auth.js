const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const User = require('../models/User');
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user || user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'User not found or suspended' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

module.exports = auth;
