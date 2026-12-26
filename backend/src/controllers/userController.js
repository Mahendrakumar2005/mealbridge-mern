const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-passwordHash');
  ApiResponse.success(res, { user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.name !== undefined) updates.name = updates.name.trim();
  if (updates.password) {
    const authService = require('../services/authService');
    updates.passwordHash = await authService.hashPassword(updates.password);
    delete updates.password;
  }
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
  ApiResponse.success(res, { user });
});
