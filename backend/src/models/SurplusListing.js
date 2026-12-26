const mongoose = require('mongoose');

const surplusListingSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', default: null },
  title: { type: String, required: true },
  description: { type: String },
  originalPrice: { type: Number, required: true, min: 0 },
  discountedPrice: { type: Number, required: true, min: 0 },
  discountPercentage: { type: Number, required: true, min: 0, max: 100 },
  availableQuantity: { type: Number, required: true, min: 0 },
  reservedQuantity: { type: Number, default: 0 },
  collectedQuantity: { type: Number, default: 0 },
  pickupStart: { type: Date, required: true },
  pickupEnd: { type: Date, required: true },
  allergens: [String],
  status: { type: String, enum: ['active', 'paused', 'removed'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('SurplusListing', surplusListingSchema);
