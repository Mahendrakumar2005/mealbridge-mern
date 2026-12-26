const SurplusListing = require('../models/SurplusListing');
const SurplusReservation = require('../models/SurplusReservation');
const Restaurant = require('../models/Restaurant');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getSurplusListings = asyncHandler(async (req, res) => {
  const { search, restaurantId, status = 'active' } = req.query;
  const query = { status };
  if (search) query.title = { $regex: escapeRegex(search), $options: 'i' };
  if (restaurantId) query.restaurant = restaurantId;
  const listings = await SurplusListing.find(query).sort({ createdAt: -1 });
  ApiResponse.success(res, { listings });
});

exports.getSurplusListingById = asyncHandler(async (req, res) => {
  const listing = await SurplusListing.findById(req.params.id);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  ApiResponse.success(res, { listing });
});

exports.createSurplusListing = asyncHandler(async (req, res) => {
  const { restaurantId, title, description, originalPrice, discountedPrice, availableQuantity, pickupStart, pickupEnd, allergens } = req.body;
  if (!restaurantId || !title || originalPrice === undefined || discountedPrice === undefined || availableQuantity === undefined || !pickupStart || !pickupEnd) return ApiResponse.error(res, 'Missing fields');
  if (typeof originalPrice !== 'number' || typeof discountedPrice !== 'number' || originalPrice <= 0) return ApiResponse.error(res, 'Invalid prices');
  if (discountedPrice <= 0 || discountedPrice >= originalPrice) return ApiResponse.error(res, 'Discounted price must be less than original');
  const discountPercentage = Math.round((1 - discountedPrice / originalPrice) * 100);
  if (discountPercentage <= 0 || discountPercentage >= 100) return ApiResponse.error(res, 'Invalid discount percentage');
  if (!Number.isInteger(availableQuantity) || availableQuantity < 0) return ApiResponse.error(res, 'Invalid quantity');
  if (new Date(pickupEnd) <= new Date(pickupStart)) return ApiResponse.error(res, 'pickupEnd must be after pickupStart');
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return ApiResponse.error(res, 'Restaurant not found', 404);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const listing = await SurplusListing.create({ restaurant: restaurantId, title, description, originalPrice, discountedPrice, discountPercentage, availableQuantity, pickupStart, pickupEnd, allergens });
  ApiResponse.success(res, { listing }, 201);
});

const editableFields = ['title', 'description', 'originalPrice', 'discountedPrice', 'availableQuantity', 'pickupStart', 'pickupEnd', 'allergens', 'status'];

exports.updateSurplusListing = asyncHandler(async (req, res) => {
  const listing = await SurplusListing.findById(req.params.id);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  if (listing.status === 'removed') return ApiResponse.error(res, 'Cannot update a removed listing');
  const restaurant = await Restaurant.findById(listing.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  const updates = {};
  for (const field of editableFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const originalPrice = updates.originalPrice ?? listing.originalPrice;
  const discountedPrice = updates.discountedPrice ?? listing.discountedPrice;
  if (typeof originalPrice !== 'number' || typeof discountedPrice !== 'number' || originalPrice <= 0 || discountedPrice <= 0 || discountedPrice >= originalPrice) {
    return ApiResponse.error(res, 'Invalid prices');
  }
  updates.discountPercentage = Math.round((1 - discountedPrice / originalPrice) * 100);
  const pickupStart = updates.pickupStart ?? listing.pickupStart;
  const pickupEnd = updates.pickupEnd ?? listing.pickupEnd;
  if (new Date(pickupEnd) <= new Date(pickupStart)) return ApiResponse.error(res, 'pickupEnd must be after pickupStart');
  if (updates.status !== undefined && !['active', 'paused', 'removed'].includes(updates.status)) return ApiResponse.error(res, 'Invalid status');
  const updated = await SurplusListing.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  ApiResponse.success(res, { listing: updated });
});

exports.deleteSurplusListing = asyncHandler(async (req, res) => {
  const listing = await SurplusListing.findById(req.params.id);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  const restaurant = await Restaurant.findById(listing.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  listing.status = 'removed';
  await listing.save();
  ApiResponse.success(res, { listing });
});

exports.toggleSurplusStatus = asyncHandler(async (req, res) => {
  const listing = await SurplusListing.findById(req.params.id);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  const restaurant = await Restaurant.findById(listing.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  if (listing.status === 'removed') return ApiResponse.error(res, 'Cannot toggle a removed listing');
  listing.status = listing.status === 'active' ? 'paused' : 'active';
  await listing.save();
  ApiResponse.success(res, { listing });
});

exports.reserveSurplus = asyncHandler(async (req, res) => {
  const { listingId, quantity } = req.body;
  if (!listingId || !quantity || quantity < 1) return ApiResponse.error(res, 'listingId and valid quantity required');
  const listing = await SurplusListing.findOne({ _id: listingId, status: 'active', pickupEnd: { $gt: new Date() } });
  if (!listing) return ApiResponse.error(res, 'Listing not available');
  const available = listing.availableQuantity - listing.reservedQuantity - listing.collectedQuantity;
  if (available < quantity) return ApiResponse.error(res, 'Insufficient quantity');
  const updated = await SurplusListing.findOneAndUpdate(
    { _id: listingId, status: 'active', pickupEnd: { $gt: new Date() }, $expr: { $gte: [{ $subtract: ['$availableQuantity', { $add: ['$reservedQuantity', '$collectedQuantity'] }] }, quantity] } },
    { $inc: { reservedQuantity: quantity } },
    { new: true }
  );
  if (!updated) return ApiResponse.error(res, 'Insufficient quantity');
  try {
    const reservation = await SurplusReservation.create({
      customer: req.user._id,
      restaurant: listing.restaurant,
      listing: listing._id,
      quantity,
      price: updated.discountedPrice,
      status: 'confirmed',
      pickupInfo: `Pickup between ${updated.pickupStart.toISOString()} and ${updated.pickupEnd.toISOString()}`,
    });
    ApiResponse.success(res, { reservation }, 201);
  } catch (err) {
    await SurplusListing.updateOne({ _id: listing._id }, { $inc: { reservedQuantity: -quantity } });
    throw err;
  }
});

exports.cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await SurplusReservation.findById(req.params.id);
  if (!reservation) return ApiResponse.error(res, 'Reservation not found', 404);
  if (String(reservation.customer) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  if (reservation.status !== 'confirmed') return ApiResponse.error(res, 'Only confirmed reservations can be cancelled');
  reservation.status = 'cancelled';
  await reservation.save();
  await SurplusListing.updateOne({ _id: reservation.listing }, { $inc: { reservedQuantity: -reservation.quantity } });
  ApiResponse.success(res, { reservation });
});

exports.collectReservation = asyncHandler(async (req, res) => {
  const reservation = await SurplusReservation.findById(req.params.id);
  if (!reservation) return ApiResponse.error(res, 'Reservation not found', 404);
  if (reservation.status !== 'confirmed') return ApiResponse.error(res, 'Only confirmed reservations can be collected');
  const listing = await SurplusListing.findById(reservation.listing);
  if (!listing) return ApiResponse.error(res, 'Listing not found', 404);
  const restaurant = await Restaurant.findById(listing.restaurant);
  if (String(restaurant.owner) !== String(req.user._id) && req.user.role !== 'admin') return ApiResponse.error(res, 'Not authorized', 403);
  reservation.status = 'collected';
  await reservation.save();
  await SurplusListing.updateOne({ _id: listing._id }, { $inc: { collectedQuantity: reservation.quantity, reservedQuantity: -reservation.quantity } });
  ApiResponse.success(res, { reservation });
});

exports.getReservations = asyncHandler(async (req, res) => {
  let query = {};
  if (req.user.role === 'customer') {
    query.customer = req.user._id;
  } else if (req.user.role === 'owner') {
    const restaurants = await Restaurant.find({ owner: req.user._id });
    const restaurantIds = restaurants.map((r) => r._id);
    query.restaurant = { $in: restaurantIds };
  }
  const reservations = await SurplusReservation.find(query).sort({ createdAt: -1 });
  ApiResponse.success(res, { reservations });
});
