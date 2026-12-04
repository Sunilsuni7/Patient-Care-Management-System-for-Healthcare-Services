const express = require('express');
const jwt = require('jsonwebtoken');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const SlotHold = require('../models/SlotHold');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ensureDoctorProfile } = require('../utils/doctorProfile');

const router = express.Router();

function serializeAppointment(appointment) {
  return {
    id: appointment._id,
    patientId: appointment.patientId?._id || appointment.patientId,
    patientName: appointment.patientId?.name,
    doctorId: appointment.doctorId?._id || appointment.doctorId,
    doctorName: appointment.doctorId?.userId?.name,
    specialization: appointment.doctorId?.specialization,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    status: appointment.status,
    consultationType: appointment.consultationType || 'In-Person',
    notes: appointment.notes,
    symptoms: appointment.notes,
    createdAt: appointment.createdAt,
  };
}

function appointmentQuery(query) {
  return query
    .populate('patientId', 'name email phone')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name email' } });
}

// Helper to extract user ID from token without forcing authentication
function getOptionalUserId(req) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    return decoded.id;
  } catch {
    return null;
  }
}

/*
 * GET /api/appointments/available-slots
 * Improvement B: Returns dynamic slot availability (base slots, booked, held, available)
 */
router.get('/available-slots', async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;
    if (!doctorId || !date) {
      return res.status(400).json({ message: 'doctorId and date are required' });
    }

    let doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      doctor = await Doctor.findOne({ userId: doctorId });
    }
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const currentUserId = getOptionalUserId(req);

    // 1. Get base slots for the selected date
    const availabilityEntry = (doctor.availability || []).find((a) => a.date === date);
    const allSlots = availabilityEntry ? availabilityEntry.timeSlots || [] : [];

    // 2. Query active booked appointments for this date with this doctor
    const activeAppointments = await Appointment.find({
      doctorId: doctor._id,
      date,
      status: { $ne: 'Cancelled' },
    }).select('timeSlot');

    const bookedSlots = activeAppointments.map((a) => (a.timeSlot || '').trim());
    const bookedSet = new Set(bookedSlots);

    // 2b. Check if the logged-in patient already has an active appointment at this date
    let patientBookedSlots = [];
    if (currentUserId) {
      const patientAppointments = await Appointment.find({
        patientId: currentUserId,
        date,
        status: { $ne: 'Cancelled' },
      }).select('timeSlot');
      patientBookedSlots = patientAppointments.map((a) => (a.timeSlot || '').trim());
    }
    const patientBookedSet = new Set(patientBookedSlots);

    // 3. Purge expired holds and retrieve active holds
    const now = new Date();
    await SlotHold.deleteMany({ doctorId: doctor._id, date, expiresAt: { $lte: now } });

    const activeHolds = await SlotHold.find({
      doctorId: doctor._id,
      date,
      expiresAt: { $gt: now },
    });

    const heldSlots = activeHolds.map((hold) => ({
      timeSlot: (hold.timeSlot || '').trim(),
      expiresAt: hold.expiresAt,
      isHeldByMe: currentUserId ? hold.patientId.toString() === currentUserId.toString() : false,
    }));

    const heldByOthersSet = new Set(
      activeHolds
        .filter((h) => !currentUserId || h.patientId.toString() !== currentUserId.toString())
        .map((h) => (h.timeSlot || '').trim())
    );

    // 4. Calculate free available slots (excluding booked slots, slots held by others, and patient's own existing booked slots)
    const availableSlots = allSlots.filter(
      (slot) => {
        const s = slot.trim();
        return !bookedSet.has(s) && !heldByOthersSet.has(s) && !patientBookedSet.has(s);
      }
    );

    res.json({
      date,
      allSlots,
      bookedSlots,
      heldSlots,
      patientBookedSlots,
      availableSlots,
    });
  } catch (error) {
    next(error);
  }
});

/*
 * POST /api/appointments/hold-slot
 * Improvement C: Soft-locking / temporary 5-minute hold on a slot
 */
router.post('/hold-slot', protect, authorize('patient'), async (req, res, next) => {
  try {
    let { doctorId, date, timeSlot } = req.body;
    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({ message: 'doctorId, date, and timeSlot are required' });
    }
    date = date.trim();
    timeSlot = timeSlot.trim();

    let doctor = await Doctor.findById(doctorId);
    if (!doctor) doctor = await Doctor.findOne({ userId: doctorId });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    // 0. Verify patient doesn't already have an active appointment scheduled at this date and time
    const patientConflict = await Appointment.findOne({
      patientId: req.user._id,
      date,
      timeSlot,
      status: { $ne: 'Cancelled' },
    });
    if (patientConflict) {
      return res.status(409).json({
        message: 'You already have an appointment scheduled at this date and time. Multiple bookings for the same time are not allowed.',
      });
    }

    // 1. Verify slot is not already booked with this doctor
    const existingApt = await Appointment.findOne({
      doctorId: doctor._id,
      date,
      timeSlot,
      status: { $ne: 'Cancelled' },
    });
    if (existingApt) {
      return res.status(409).json({ message: 'That time slot is already booked.' });
    }

    // 2. Clear expired holds on this slot
    const now = new Date();
    await SlotHold.deleteMany({
      doctorId: doctor._id,
      date,
      timeSlot,
      expiresAt: { $lte: now },
    });

    // 3. Check if held by another patient
    const existingHold = await SlotHold.findOne({
      doctorId: doctor._id,
      date,
      timeSlot,
      expiresAt: { $gt: now },
    });

    if (existingHold && !existingHold.patientId.equals(req.user._id)) {
      return res.status(409).json({
        message: 'This time slot is temporarily reserved by another patient. Please select another slot.',
      });
    }

    // 4. Release any existing hold by THIS patient so each patient only holds one slot at a time
    await SlotHold.deleteMany({ patientId: req.user._id });

    // 5. Create new 5-minute hold
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const hold = await SlotHold.create({
      doctorId: doctor._id,
      patientId: req.user._id,
      date,
      timeSlot,
      expiresAt,
    });

    // 6. Broadcast real-time slot_held event
    const io = req.app.get('io');
    if (io) {
      io.to(`doctor:${doctor._id}`).emit('slot_held', {
        doctorId: doctor._id.toString(),
        date,
        timeSlot,
        patientId: req.user._id.toString(),
        expiresAt,
      });
    }

    res.json({
      message: 'Slot held successfully for 5 minutes',
      hold: {
        date,
        timeSlot,
        expiresAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This time slot is temporarily reserved by another patient.',
      });
    }
    next(error);
  }
});

/*
 * POST /api/appointments/release-slot
 * Improvement C: Releases an active slot hold
 */
router.post('/release-slot', protect, authorize('patient'), async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot } = req.body;

    let targetDoctorId = doctorId;
    if (doctorId) {
      const doctor = await Doctor.findById(doctorId) || await Doctor.findOne({ userId: doctorId });
      if (doctor) targetDoctorId = doctor._id;
    }

    const query = { patientId: req.user._id };
    if (targetDoctorId) query.doctorId = targetDoctorId;
    if (date) query.date = date;
    if (timeSlot) query.timeSlot = timeSlot;

    const removedHolds = await SlotHold.find(query);
    await SlotHold.deleteMany(query);

    // Broadcast release event
    const io = req.app.get('io');
    if (io && removedHolds.length > 0) {
      for (const hold of removedHolds) {
        io.to(`doctor:${hold.doctorId}`).emit('slot_released', {
          doctorId: hold.doctorId.toString(),
          date: hold.date,
          timeSlot: hold.timeSlot,
        });
      }
    }

    res.json({ message: 'Slot hold released successfully' });
  } catch (error) {
    next(error);
  }
});

/*
 * POST /api/appointments
 * Improvement A, C, D, E: Booking with conflict prevention & socket broadcast
 */
router.post('/', protect, authorize('patient'), async (req, res, next) => {
  try {
    let { doctorId, date, timeSlot, notes, symptoms, consultationType } = req.body;
    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({ message: 'Doctor, date, and time slot are required' });
    }
    date = date.trim();
    timeSlot = timeSlot.trim();

    let doctor = await Doctor.findById(doctorId);
    if (!doctor) doctor = await Doctor.findOne({ userId: doctorId });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    // Improvement D: Check if patient already has an active appointment at this date & time
    const patientConflict = await Appointment.findOne({
      patientId: req.user._id,
      date,
      timeSlot,
      status: { $ne: 'Cancelled' },
    });
    if (patientConflict) {
      return res.status(409).json({
        message: 'You already have another active appointment scheduled at this date and time. Multiple bookings for the same time are not permitted.',
      });
    }

    // Improvement C: Check if slot is held by another patient
    const activeHold = await SlotHold.findOne({
      doctorId: doctor._id,
      date,
      timeSlot,
      expiresAt: { $gt: new Date() },
    });
    if (activeHold && !activeHold.patientId.equals(req.user._id)) {
      return res.status(409).json({
        message: 'This time slot is temporarily reserved by another patient. Please select another slot.',
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId: doctor._id,
      date,
      timeSlot,
      consultationType: ['Video', 'In-Person'].includes(consultationType) ? consultationType : 'In-Person',
      notes: notes || symptoms,
    });

    // Remove any hold for this slot and patient
    await SlotHold.deleteMany({
      doctorId: doctor._id,
      date,
      timeSlot,
    });

    // Improvement E: Broadcast slot_booked real-time event
    const io = req.app.get('io');
    if (io) {
      io.to(`doctor:${doctor._id}`).emit('slot_booked', {
        doctorId: doctor._id.toString(),
        date,
        timeSlot,
      });
    }

    const populatedAppointment = await appointmentQuery(Appointment.findById(appointment._id));
    res.status(201).json({ appointment: serializeAppointment(populatedAppointment) });
  } catch (error) {
    if (error.code === 11000) {
      const isPatientConflict =
        error.keyPattern?.patientId ||
        (error.message && error.message.includes('patientId_1_date_1_timeSlot_1'));
      if (isPatientConflict) {
        return res.status(409).json({
          message: 'You already have another appointment scheduled at this date and time. Multiple bookings for the same time are not permitted.',
        });
      }
      return res.status(409).json({ message: 'That time slot is already booked.' });
    }
    next(error);
  }
});

router.get('/patient', protect, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await appointmentQuery(
      Appointment.find({ patientId: req.user._id }).sort({ date: -1, createdAt: -1 })
    );
    res.json({ appointments: appointments.map(serializeAppointment) });
  } catch (error) {
    next(error);
  }
});

router.get('/doctor', protect, authorize('doctor'), async (req, res, next) => {
  try {
    let doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) doctor = await ensureDoctorProfile(req.user);
    const appointments = await appointmentQuery(
      Appointment.find({ doctorId: doctor._id }).sort({ date: 1, timeSlot: 1 })
    );
    res.json({ appointments: appointments.map(serializeAppointment) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', protect, authorize('doctor', 'admin', 'patient'), async (req, res, next) => {
  try {
    const allowed = ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid appointment status' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || !doctor._id.equals(appointment.doctorId)) {
        return res.status(403).json({ message: 'Appointment is not assigned to you' });
      }
    }

    if (req.user.role === 'patient') {
      if (req.body.status !== 'Cancelled') {
        return res.status(403).json({ message: 'Patients can only cancel appointments' });
      }
      if (!appointment.patientId.equals(req.user._id)) {
        return res.status(403).json({ message: 'Appointment is not assigned to you' });
      }
    }

    appointment.status = req.body.status;
    await appointment.save();

    // Improvement A & E: If appointment was cancelled, broadcast slot_cancelled to free slot in real time
    if (req.body.status === 'Cancelled') {
      const io = req.app.get('io');
      if (io) {
        io.to(`doctor:${appointment.doctorId}`).emit('slot_cancelled', {
          doctorId: appointment.doctorId.toString(),
          date: appointment.date,
          timeSlot: appointment.timeSlot,
        });
      }
    }

    const populatedAppointment = await appointmentQuery(Appointment.findById(appointment._id));
    res.json({ appointment: serializeAppointment(populatedAppointment) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;