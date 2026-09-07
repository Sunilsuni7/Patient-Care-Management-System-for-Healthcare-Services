const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

function serializeAppointment(appointment) {
  return { id: appointment._id, patientId: appointment.patientId?._id || appointment.patientId, patientName: appointment.patientId?.name, doctorId: appointment.doctorId?._id || appointment.doctorId, doctorName: appointment.doctorId?.userId?.name, specialization: appointment.doctorId?.specialization, date: appointment.date, timeSlot: appointment.timeSlot, status: appointment.status, notes: appointment.notes, symptoms: appointment.notes, createdAt: appointment.createdAt };
}

function appointmentQuery(query) {
  return query.populate('patientId', 'name email phone').populate({ path: 'doctorId', populate: { path: 'userId', select: 'name email' } });
}

router.post('/', protect, authorize('patient'), async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, notes, symptoms } = req.body;
    if (!doctorId || !date || !timeSlot) return res.status(400).json({ message: 'Doctor, date, and time slot are required' });
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    const appointment = await Appointment.create({ patientId: req.user._id, doctorId, date, timeSlot, notes: notes || symptoms });
    res.status(201).json({ appointment: serializeAppointment(await appointmentQuery(Appointment.findById(appointment._id))) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That time slot is already booked' });
    next(error);
  }
});

router.get('/patient', protect, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await appointmentQuery(Appointment.find({ patientId: req.user._id }).sort({ date: -1, createdAt: -1 }));
    res.json({ appointments: appointments.map(serializeAppointment) });
  } catch (error) {
    next(error);
  }
});

router.get('/doctor', protect, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });
    const appointments = await appointmentQuery(Appointment.find({ doctorId: doctor._id }).sort({ date: 1, timeSlot: 1 }));
    res.json({ appointments: appointments.map(serializeAppointment) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', protect, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const allowed = ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid appointment status' });
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || !doctor._id.equals(appointment.doctorId)) return res.status(403).json({ message: 'Appointment is not assigned to you' });
    }
    appointment.status = req.body.status;
    await appointment.save();
    res.json({ appointment: serializeAppointment(await appointmentQuery(Appointment.findById(appointment._id))) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;