const User = require('../models/User');
const authService = require('../services/authService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return ApiResponse.error(res, 'Name, email and password are required');
  if (!['customer', 'owner', 'admin'].includes(role || 'customer')) return ApiResponse.error(res, 'Invalid role');
  const existing = await User.findOne({ email });
  if (existing) return ApiResponse.error(res, 'Email already registered', 409);
  const passwordHash = await authService.hashPassword(password);
  const user = await User.create({ name, email, passwordHash, role: role || 'customer' });
  const token = authService.generateToken(user);
  ApiResponse.success(res, { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token }, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return ApiResponse.error(res, 'Email and password required');
  const user = await User.findOne({ email });
  if (!user || !(await authService.comparePassword(password, user.passwordHash))) return ApiResponse.error(res, 'Invalid credentials', 401);
  if (user.status !== 'active') return ApiResponse.error(res, 'Account suspended', 403);
  const token = authService.generateToken(user);
  ApiResponse.success(res, { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
});
