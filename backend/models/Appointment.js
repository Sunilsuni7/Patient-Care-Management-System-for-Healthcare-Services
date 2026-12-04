
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },

    date: {
      type: String,
      required: true,
      trim: true,
    },

    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
    },

    consultationType: {
      type: String,
      enum: ['In-Person', 'Video'],
      default: 'In-Person',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

// 1. Prevent double booking a DOCTOR for the same date and time slot
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Pending', 'Confirmed', 'Completed'] } },
  }
);

// 2. Prevent a PATIENT from booking more than one appointment for the same date and time slot
appointmentSchema.index(
  { patientId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Pending', 'Confirmed', 'Completed'] } },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
