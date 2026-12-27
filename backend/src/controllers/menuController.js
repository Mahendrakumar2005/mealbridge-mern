const MenuItem = require('../models/MenuItem');
const Restaurant = require('../models/Restaurant');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getMenuItems = asyncHandler(async (req, res) => {
  const { restaurantId } = req.query;
  if (restaurantId) {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);

    const role = req.user?.role;
    if (role === 'admin') {
      const items = await MenuItem.find({ restaurant: restaurantId });
      return ApiResponse.success(res, { items });
    }
    if (role === 'owner') {
      if (String(restaurant.owner) !== String(req.user._id)) {
        return ApiResponse.error(res, 'Not authorized', 403);
      }
      const items = await MenuItem.find({ restaurant: restaurantId });
      return ApiResponse.success(res, { items });
    }
    if (!restaurant.active || restaurant.approvalStatus !== 'approved') {
      return ApiResponse.error(res, 'Restaurant not found', 404);
    }
    const items = await MenuItem.find({ restaurant: restaurantId });
    return ApiResponse.success(res, { items });
  }

  const role = req.user?.role;
  let restaurantQuery = {};
  if (role === 'owner') {
    restaurantQuery.owner = req.user._id;
  } else if (role !== 'admin') {
    restaurantQuery = { approvalStatus: 'approved', active: true };
  }

  const restaurants = await Restaurant.find(restaurantQuery).select('_id');
  const restaurantIds = restaurants.map((restaurant) => restaurant._id);
  const items = await MenuItem.find({ restaurant: { $in: restaurantIds } });
  ApiResponse.success(res, { items });
});

exports.createMenuItem = asyncHandler(async (req, res) => {
  const { restaurantId, name, description, category, price, availability, image, allergens } = req.body;
  if (!restaurantId || !name || !category || price === undefined) return ApiResponse.error(res, 'Missing required fields');
  if (typeof price !== 'number' || price < 0) return ApiResponse.error(res, 'Invalid price');
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const item = await MenuItem.create({ restaurant: restaurantId, name, description, category, price, availability: availability !== undefined ? availability : true, image, allergens });
  ApiResponse.success(res, { item }, 201);
});

const editableFields = ['name', 'description', 'category', 'price', 'availability', 'image', 'allergens'];

exports.updateMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) return ApiResponse.error(res, 'Menu item not found', 404);
  const restaurant = await Restaurant.findById(item.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const updates = {};
  for (const field of editableFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const updated = await MenuItem.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  ApiResponse.success(res, { item: updated });
});

exports.deleteMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) return ApiResponse.error(res, 'Menu item not found', 404);
  const restaurant = await Restaurant.findById(item.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  await item.deleteOne();
  ApiResponse.success(res, { message: 'Menu item deleted' });
});
