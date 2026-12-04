const mongoose = require('mongoose');

const adherenceLogSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    medicineName: {
      type: String,
      required: true,
      trim: true,
    },
    dosage: {
      type: String,
      trim: true,
    },
    timingCategory: {
      type: String,
      trim: true,
    },
    scheduledTime: {
      type: Date,
      default: Date.now,
    },
    takenTime: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['taken', 'missed', 'skipped'],
      default: 'taken',
    },
  },
  {
    timestamps: true,
  }
);

adherenceLogSchema.index({ patientId: 1, createdAt: -1 });

module.exports = mongoose.model('AdherenceLog', adherenceLogSchema);
