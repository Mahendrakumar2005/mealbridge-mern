const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Restaurant = require('../models/Restaurant');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.createOrder = asyncHandler(async (req, res) => {
  const { restaurantId, items } = req.body;
  if (!restaurantId || !Array.isArray(items) || items.length === 0) return ApiResponse.error(res, 'restaurantId and items required');
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant || !restaurant.active || restaurant.approvalStatus !== 'approved') {
    return ApiResponse.error(res, 'Restaurant not available', 404);
  }
  // Aggregate duplicate menu items
  const aggregated = new Map();
  for (const item of items) {
    if (!item.menuItemId || !item.quantity || item.quantity < 1) return ApiResponse.error(res, 'Invalid item');
    const menuItem = await MenuItem.findById(item.menuItemId);
    if (!menuItem || String(menuItem.restaurant) !== String(restaurantId)) return ApiResponse.error(res, 'Invalid menu item for restaurant');
    if (!menuItem.availability) return ApiResponse.error(res, 'Menu item unavailable');
    const existing = aggregated.get(item.menuItemId) || { menuItem, quantity: 0 };
    existing.quantity += item.quantity;
    aggregated.set(item.menuItemId, existing);
  }
  const orderItems = [];
  for (const [menuItemId, { menuItem, quantity }] of aggregated) {
    orderItems.push({ menuItem: menuItem._id, name: menuItem.name, price: menuItem.price, quantity });
  }
  const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const order = await Order.create({
    customer: req.user._id,
    restaurant: restaurantId,
    items: orderItems,
    total,
    status: 'pending',
    statusHistory: [{ status: 'pending', at: new Date(), note: 'Order placed' }],
  });
  ApiResponse.success(res, { order }, 201);
});

exports.getOrders = asyncHandler(async (req, res) => {
  if (req.user.role === 'owner') {
    const restaurants = await Restaurant.find({ owner: req.user._id });
    const restaurantIds = restaurants.map((r) => r._id);
    const orders = await Order.find({ restaurant: { $in: restaurantIds } }).sort({ createdAt: -1 });
    return ApiResponse.success(res, { orders });
  }
  const filter = {};
  if (req.user.role !== 'admin') filter.customer = req.user._id;
  const orders = await Order.find(filter).sort({ createdAt: -1 });
  ApiResponse.success(res, { orders });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return ApiResponse.error(res, 'Order not found', 404);
  if (String(order.customer) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  ApiResponse.success(res, { order });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return ApiResponse.error(res, 'Order not found', 404);
  // Ownership: restaurant owner of the order, or admin
  if (req.user.role !== 'admin') {
    const restaurant = await Restaurant.findById(order.restaurant);
    if (!restaurant || String(restaurant.owner) !== String(req.user._id)) return ApiResponse.error(res, 'Not authorized', 403);
  }
  const allowed = {
    pending: ['accepted', 'rejected'],
    accepted: ['preparing'],
    preparing: ['ready'],
    ready: ['completed'],
  };
  const current = order.status;
  if (!allowed[current] || !allowed[current].includes(req.body.status)) {
    return ApiResponse.error(res, `Invalid status transition from ${current} to ${req.body.status}`);
  }
  const status = req.body.status;
  order.status = status;
  if (status === 'rejected') order.cancellationReason = req.body.reason || 'Rejected';
  if (status === 'cancelled') order.cancellationReason = req.body.reason || 'Cancelled';
  order.statusHistory.push({ status, at: new Date(), note: req.body.note || status });
  await order.save();
  ApiResponse.success(res, { order });
});

exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return ApiResponse.error(res, 'Order not found', 404);
  if (String(order.customer) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  if (order.status !== 'pending') return ApiResponse.error(res, 'Only pending orders can be cancelled');
  order.status = 'cancelled';
  order.cancellationReason = req.body.reason || 'Cancelled';
  order.statusHistory.push({ status: 'cancelled', at: new Date(), note: order.cancellationReason });
  await order.save();
  ApiResponse.success(res, { order });
});
