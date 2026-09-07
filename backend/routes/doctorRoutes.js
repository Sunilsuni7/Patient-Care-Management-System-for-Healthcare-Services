const express = require('express');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

function serializeDoctor(doctor) {
  const user = doctor.userId;
  return { id: doctor._id, userId: user?._id || doctor.userId, name: user?.name, email: user?.email, phone: user?.phone, specialization: doctor.specialization, experience: doctor.experience, fees: doctor.fees, availability: doctor.availability, availableDates: doctor.availability.map((slot) => slot.date), timeSlots: Object.fromEntries(doctor.availability.map((slot) => [slot.date, slot.timeSlots])) };
}

const populated = (query) => query.populate('userId', 'name email phone');

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.specialization) filter.specialization = new RegExp(req.query.specialization, 'i');
    let doctors = await populated(Doctor.find(filter).sort({ createdAt: -1 }));
    if (req.query.search) {
      const term = req.query.search.toLowerCase();
      doctors = doctors.filter((doctor) => `${doctor.userId.name} ${doctor.specialization}`.toLowerCase().includes(term));
    }
    res.json({ doctors: doctors.map(serializeDoctor) });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doctor = await populated(Doctor.findById(req.params.id));
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    res.json({ doctor: serializeDoctor(doctor) });
  } catch (error) {
    next(error);
  }
});

router.post('/', protect, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const { userId, specialization, experience, fees, availability } = req.body;
    const ownerId = req.user.role === 'doctor' ? req.user._id : userId;
    const owner = await User.findById(ownerId);
    if (!owner) return res.status(404).json({ message: 'Doctor user not found' });
    if (owner.role !== 'doctor') return res.status(400).json({ message: 'The linked user must have the doctor role' });
    const doctor = await Doctor.create({ userId: ownerId, specialization, experience, fees, availability });
    res.status(201).json({ doctor: serializeDoctor(await populated(Doctor.findById(doctor._id))) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'A doctor profile already exists for this user' });
    next(error);
  }
});

module.exports = router;