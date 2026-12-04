const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    adherencePercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    totalScheduledDoses: {
      type: Number,
      default: 0,
    },
    takenDosesCount: {
      type: Number,
      default: 0,
    },
    streakDays: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['completed', 'partial', 'missed'],
      default: 'partial',
    },
  },
  {
    timestamps: true,
  }
);

progressLogSchema.index({ patientId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('ProgressLog', progressLogSchema);
