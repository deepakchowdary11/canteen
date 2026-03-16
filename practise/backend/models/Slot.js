const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
    timeRange: { type: String, required: true, unique: true },
    maxLimit: { type: Number, required: true, default: 5 },
    currentBookings: { type: Number, default: 0 }
});

module.exports = mongoose.model('Slot', slotSchema);
