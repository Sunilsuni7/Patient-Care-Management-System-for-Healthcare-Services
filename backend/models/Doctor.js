const mongoose = require('mongoose');

const availabilitySlotSchema = new mongoose.Schema(
  { date: { type: String, required: true }, timeSlots: { type: [String], default: [] } },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: String, required: true, trim: true },
    experience: { type: Number, min: 0, default: 0 },
    fees: { type: Number, min: 0, default: 0 },
    availability: { type: [availabilitySlotSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);