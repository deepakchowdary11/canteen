const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  available: { type: Boolean, default: true },
  stock: { type: Number, default: 0 },
  imageUrl: { type: String, default: '' },
  prepTime: { type: Number, default: 5 }, // Default prep time in minutes
  isSpecial: { type: Boolean, default: false },
  specialDate: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Menu', menuSchema);
