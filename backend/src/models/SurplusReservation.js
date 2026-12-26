const mongoose = require('mongoose');

const surplusReservationSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'SurplusListing', required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'collected'], default: 'pending' },
  pickupInfo: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('SurplusReservation', surplusReservationSchema);
