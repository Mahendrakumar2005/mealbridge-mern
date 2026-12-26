const User = require('../models/User');
const authService = require('../services/authService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-passwordHash');
  ApiResponse.success(res, { user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
  if (req.body.contactInfo !== undefined) updates.contactInfo = req.body.contactInfo;
  if (req.body.password) {
    updates.passwordHash = await authService.hashPassword(String(req.body.password));
  }
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('-passwordHash');
  ApiResponse.success(res, { user });
});
