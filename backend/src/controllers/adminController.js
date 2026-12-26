const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const SurplusListing = require('../models/SurplusListing');
const SurplusReservation = require('../models/SurplusReservation');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-passwordHash');
  ApiResponse.success(res, { users });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return ApiResponse.error(res, 'User not found', 404);
  user.status = req.body.status === 'active' ? 'active' : 'suspended';
  await user.save();
  ApiResponse.success(res, { user });
});

exports.getRestaurants = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find();
  ApiResponse.success(res, { restaurants });
});

exports.moderateListing = asyncHandler(async (req, res) => {
  const listing = await SurplusListing.findById(req.params.id);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  listing.status = req.body.status || listing.status;
  await listing.save();
  ApiResponse.success(res, { listing });
});

exports.getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  ApiResponse.success(res, { orders });
});

exports.getReservations = asyncHandler(async (req, res) => {
  const reservations = await SurplusReservation.find().sort({ createdAt: -1 });
  ApiResponse.success(res, { reservations });
});
