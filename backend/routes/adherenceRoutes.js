const express = require('express');
const AdherenceLog = require('../models/AdherenceLog');
const ProgressLog = require('../models/ProgressLog');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/adherence/log - Log a medication dose taken or missed
router.post('/log', protect, async (req, res, next) => {
  try {
    const { medicineName, dosage, timingCategory, scheduledTime, takenTime, status, totalDoses, takenCount } = req.body;
    if (!medicineName) {
      return res.status(400).json({ message: 'Medicine name is required' });
    }

    const log = await AdherenceLog.create({
      patientId: req.user._id,
      medicineName,
      dosage,
      timingCategory,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : new Date(),
      takenTime: takenTime ? new Date(takenTime) : new Date(),
      status: status || 'taken',
    });

    // Update ProgressLog for today
    const todayStr = new Date().toISOString().slice(0, 10);
    const total = Number(totalDoses) || 1;
    const taken = Number(takenCount) || 1;
    const pct = Math.min(100, Math.round((taken / total) * 100));

    const progress = await ProgressLog.findOneAndUpdate(
      { patientId: req.user._id, date: todayStr },
      {
        patientId: req.user._id,
        date: todayStr,
        adherencePercentage: pct,
        totalScheduledDoses: total,
        takenDosesCount: taken,
        status: pct >= 100 ? 'completed' : pct > 0 ? 'partial' : 'missed',
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: 'Adherence dose logged successfully', log, progress });
  } catch (error) {
    next(error);
  }
});

// GET /api/adherence/patient - Retrieve patient adherence and progress history
router.get('/patient', protect, async (req, res, next) => {
  try {
    const logs = await AdherenceLog.find({ patientId: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const progress = await ProgressLog.find({ patientId: req.user._id }).sort({ date: -1 }).limit(14);
    res.json({ logs, progress });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
