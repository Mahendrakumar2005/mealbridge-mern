const Restaurant = require('../models/Restaurant');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getRestaurants = asyncHandler(async (req, res) => {
  const { search, cuisine, page = 1, limit = 10 } = req.query;
  const query = {};
  if (req.user?.role === 'owner') {
    query.$or = [{ approvalStatus: 'approved' }, { owner: req.user._id }];
  } else if (req.user?.role !== 'admin') {
    query.approvalStatus = 'approved';
  }
  if (search) query.name = { $regex: escapeRegex(search), $options: 'i' };
  if (cuisine) query.cuisine = cuisine;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;
  const restaurants = await Restaurant.find(query).skip(skip).limit(limitNum).sort({ createdAt: -1 });
  ApiResponse.success(res, { restaurants, page: pageNum, limit: limitNum });
});

exports.getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant || !restaurant.active || (restaurant.approvalStatus !== 'approved' && req.user?.role !== 'admin' && String(restaurant.owner) !== String(req.user?._id))) {
    return ApiResponse.error(res, 'Restaurant not found', 404);
  }
  ApiResponse.success(res, { restaurant });
});

exports.createRestaurant = asyncHandler(async (req, res) => {
  const { name, description, address, cuisine, operatingHours, images } = req.body;
  if (!name || !address || !cuisine) return ApiResponse.error(res, 'Name, address and cuisine required');
  const restaurant = await Restaurant.create({ owner: req.user._id, name, description, address, cuisine, operatingHours, images });
  ApiResponse.success(res, { restaurant }, 201);
});

const editableFields = ['name', 'description', 'address', 'cuisine', 'operatingHours', 'images', 'active'];

exports.updateRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const updates = {};
  for (const field of editableFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const updated = await Restaurant.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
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
