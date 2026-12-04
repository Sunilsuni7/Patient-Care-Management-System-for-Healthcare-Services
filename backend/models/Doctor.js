const mongoose = require('mongoose');

const availabilitySlotSchema = new mongoose.Schema(
  { date: { type: String, required: true }, timeSlots: { type: [String], default: [] } },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    patientName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: String, required: true, trim: true },
    experience: { type: Number, min: 0, default: 0 },
    fees: { type: Number, min: 0, default: 0 },
    availability: { type: [availabilitySlotSchema], default: [] },
    reviews: { type: [reviewSchema], default: [] },
    rating: { type: Number, default: 5 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);