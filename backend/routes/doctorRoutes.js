const express = require('express');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Review = require('../models/Review');
const { protect, authorize } = require('../middleware/authMiddleware');
const { syncDoctorProfiles, filterFutureAvailability } = require('../utils/doctorProfile');

const router = express.Router();

function serializeDoctor(doctor, reviewsList = null) {
  const user = doctor.userId && typeof doctor.userId === 'object' ? doctor.userId : {};
  const rawAvailability = Array.isArray(doctor.availability) ? doctor.availability : [];
  const availability = filterFutureAvailability(rawAvailability);
  const name = user.name || 'Doctor';

  // Use provided reviewsList or doctor's embedded reviews
  const reviews = Array.isArray(reviewsList) ? reviewsList : (Array.isArray(doctor.reviews) ? doctor.reviews : []);
  const reviewCount = reviews.length;
  const rating =
    reviewCount > 0
      ? Number((reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviewCount).toFixed(1))
      : (doctor.rating || 5);

  return {
    id: doctor._id,
    userId: user._id || doctor.userId,
    name,
    email: user.email,
    phone: user.phone,
    specialization: doctor.specialization,
    experience: doctor.experience,
    fees: doctor.fees,
    hospital: 'HealthCarePro Clinic',
    rating,
    reviewCount,
    reviews: reviews.map((r) => ({
      id: r._id || r.id,
      patient: r.patientName || r.patient || 'Verified Patient',
      rating: Number(r.rating) || 5,
      comment: r.comment || '',
      appointmentId: r.appointmentId,
      createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : 'Recent',
    })),
    image: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
    availability,
    availableDates: availability.map((slot) => slot.date),
    timeSlots: Object.fromEntries(availability.map((slot) => [slot.date, slot.timeSlots || []])),
  };
}

const populated = (query) => query.populate('userId', 'name email phone');

// GET /api/doctors - List all doctors with their verified database reviews & average ratings
router.get('/', async (req, res, next) => {
  try {
    const doctorUsers = await User.find({ role: 'doctor' });
    await syncDoctorProfiles(doctorUsers);

    const filter = {};
    if (req.query.specialization && req.query.specialization !== 'All') {
      filter.specialization = new RegExp(req.query.specialization, 'i');
    }
    let doctors = await populated(Doctor.find(filter).sort({ createdAt: -1 }));
    if (req.query.search) {
      const term = req.query.search.toLowerCase();
      doctors = doctors.filter((doctor) => `${doctor.userId?.name || ''} ${doctor.specialization}`.toLowerCase().includes(term));
    }

    // Populate reviews for each doctor from Review collection if embedded is empty
    const serialized = await Promise.all(
      doctors.map(async (doc) => {
        let reviews = Array.isArray(doc.reviews) && doc.reviews.length > 0 ? doc.reviews : [];
        if (reviews.length === 0) {
          const dbReviews = await Review.find({
            $or: [{ doctorId: doc._id }, { doctorUserId: doc.userId?._id || doc.userId }],
          }).sort({ createdAt: -1 });
          if (dbReviews.length > 0) {
            reviews = dbReviews;
          }
        }
        return serializeDoctor(doc, reviews);
      })
    );

    res.json({ doctors: serialized });
  } catch (error) {
    next(error);
  }
});

// GET /api/doctors/:id - Get specific doctor profile along with all public patient reviews
router.get('/:id', async (req, res, next) => {
  try {
    const isId = mongoose.Types.ObjectId.isValid(req.params.id);
    let doctor = null;

    if (isId) {
      doctor = await populated(Doctor.findById(req.params.id));
      if (!doctor) doctor = await populated(Doctor.findOne({ userId: req.params.id }));
    }

    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    // Fetch all reviews from Review collection (visible to other users)
    const dbReviews = await Review.find({
      $or: [{ doctorId: doctor._id }, { doctorUserId: doctor.userId?._id || doctor.userId }],
    }).sort({ createdAt: -1 });

    // Fallback to embedded reviews if any
    const allReviews = dbReviews.length > 0 ? dbReviews : (doctor.reviews || []);

    res.json({ doctor: serializeDoctor(doctor, allReviews) });
  } catch (error) {
    next(error);
  }
});

// POST /api/doctors - Doctor profile creation (protected)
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

// POST /api/doctors/:id/reviews - Submit review and store persistently in database
router.post('/:id/reviews', protect, async (req, res, next) => {
  try {
    const { rating, comment, appointmentId } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ message: 'Rating and review comment are required' });
    }
    const numRating = Number(rating);
    if (isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5 stars' });
    }

    const isId = mongoose.Types.ObjectId.isValid(req.params.id);
    let doctor = null;
    if (isId) {
      doctor = await populated(Doctor.findById(req.params.id));
      if (!doctor) doctor = await populated(Doctor.findOne({ userId: req.params.id }));
    }

    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    const doctorUserId = doctor.userId?._id || doctor.userId;

    // 1. Create in dedicated Review collection
    const reviewRecord = await Review.create({
      doctorId: doctor._id,
      doctorUserId: doctorUserId,
      patientId: req.user._id,
      patientName: req.user.name,
      rating: numRating,
      comment: comment.trim(),
      appointmentId: appointmentId && mongoose.Types.ObjectId.isValid(appointmentId) ? appointmentId : null,
    });

    // 2. Also push to Doctor embedded reviews array
    if (!Array.isArray(doctor.reviews)) {
      doctor.reviews = [];
    }
    doctor.reviews.push({
      _id: reviewRecord._id,
      patientId: req.user._id,
      patientName: req.user.name,
      rating: numRating,
      comment: comment.trim(),
      appointmentId: reviewRecord.appointmentId,
      createdAt: reviewRecord.createdAt,
    });

    // 3. Recalculate doctor average rating and review count in Doctor collection
    const allDocReviews = await Review.find({ doctorId: doctor._id });
    const reviewCount = allDocReviews.length;
    const avgRating = Number((allDocReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1));

    doctor.reviewCount = reviewCount;
    doctor.rating = avgRating;
    await doctor.save();

    res.status(201).json({
      message: 'Review saved in database and published successfully',
      review: reviewRecord,
      doctor: serializeDoctor(doctor, allDocReviews),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;