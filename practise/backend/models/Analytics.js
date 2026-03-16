const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  date: String,
  hour: Number,
  ordersCount: { type: Number, default: 0 },
  revenue: { type: Number, default: 0 },
  peakHour: Boolean,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Analytics', analyticsSchema);
