const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const SurplusListing = require('../models/SurplusListing');
const SurplusReservation = require('../models/SurplusReservation');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalRestaurants, totalOrders, activeListings, reservations, collected] = await Promise.all([
    User.countDocuments(),
    Restaurant.countDocuments({ approvalStatus: 'approved' }),
    Order.countDocuments(),
    SurplusListing.countDocuments({ status: 'active' }),
    SurplusReservation.countDocuments({ status: 'confirmed' }),
    SurplusReservation.countDocuments({ status: 'collected' }),
  ]);
  ApiResponse.success(res, { stats: { totalUsers, totalRestaurants, totalOrders, activeListings, reservations, collected } });
});
