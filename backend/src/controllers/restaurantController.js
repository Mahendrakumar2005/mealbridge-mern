const Restaurant = require('../models/Restaurant');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getRestaurants = asyncHandler(async (req, res) => {
  const { search, cuisine, page = 1, limit = 10 } = req.query;
  const query = {};
  if (req.user?.role !== 'admin') query.approvalStatus = 'approved';
  if (search) query.name = { $regex: search, $options: 'i' };
  if (cuisine) query.cuisine = cuisine;
  const skip = (page - 1) * limit;
  const restaurants = await Restaurant.find(query).skip(skip).limit(limit).sort({ createdAt: -1 });
  ApiResponse.success(res, { restaurants, page, limit });
});

exports.getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant || !restaurant.active) return ApiResponse.error(res, 'Restaurant not found', 404);
  ApiResponse.success(res, { restaurant });
});

exports.createRestaurant = asyncHandler(async (req, res) => {
  const { name, description, address, cuisine, operatingHours, images } = req.body;
  if (!name || !address || !cuisine) return ApiResponse.error(res, 'Name, address and cuisine required');
  const restaurant = await Restaurant.create({ owner: req.user._id, name, description, address, cuisine, operatingHours, images });
  ApiResponse.success(res, { restaurant }, 201);
});

exports.updateRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const updates = { ...req.body };
  const updated = await Restaurant.findByIdAndUpdate(req.params.id, updates, { new: true });
  ApiResponse.success(res, { restaurant: updated });
});

exports.approveRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  restaurant.approvalStatus = 'approved';
  await restaurant.save();
  ApiResponse.success(res, { restaurant });
});

exports.rejectRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  restaurant.approvalStatus = 'rejected';
  await restaurant.save();
  ApiResponse.success(res, { restaurant });
});
