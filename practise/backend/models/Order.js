const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true }
});

const orderSchema = new mongoose.Schema({
  tokenNumber: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, default: 'Waiting' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  slot: { type: String, required: true },
  estimatedWaitTime: Number,
  position: Number,
  orderType: { type: String, enum: ['student', 'faculty'], default: 'student' },
  priority: { type: String, enum: ['normal', 'high'], default: 'normal' },
  servedAt: Date,
  readyAt: Date,
  items: [orderItemSchema],
  totalPrepTime: { type: Number, default: 5 }, // Preperation time in minutes
  rating: { type: Number, min: 1, max: 5 },
  feedback: { type: String },
  paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
  paymentMethod: { type: String, enum: ['UPI', 'Cash', 'None'], default: 'None' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
