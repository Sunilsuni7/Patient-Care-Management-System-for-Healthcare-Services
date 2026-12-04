const express = require('express');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ensureDoctorProfile } = require('../utils/doctorProfile');

const router = express.Router();

// Middleware to protect admin routes
router.use(protect, authorize('admin'));

// Helper function to generate temporary password
function generateTemporaryPassword() {
  return Math.random().toString(36).slice(-8) + 'Temp1!';
}

// Helper function to return user without password
function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    specialty: user.specialty,
    experience: user.experience,
    licenseNumber: user.licenseNumber,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/admin/create-doctor
 * Create a new doctor account (admin only)
 * Body: { name, email, specialty, phone, experience, licenseNumber }
 */
router.post('/create-doctor', async (req, res, next) => {
  try {
    const { name, email, specialty, phone, experience, licenseNumber } = req.body;

    // Validation
    if (!name || !email || !specialty) {
      return res.status(400).json({
        message: 'Name, email, and specialty are required',
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    // Generate temporary password
    const temporaryPassword = generateTemporaryPassword();

    // Create new doctor user
    const doctor = await User.create({
      name,
      email: email.toLowerCase(),
      password: temporaryPassword,
      role: 'doctor',
      specialty,
      phone,
      experience: experience || 0,
      licenseNumber,
      isPasswordChanged: false, // Force password change on first login
    });

    await ensureDoctorProfile(doctor);

    res.status(201).json({
      message: 'Doctor account created successfully',
      doctor: publicUser(doctor),
      temporaryPassword, // Send temporary password in response (in production, send via email)
      note: 'The doctor must change their password on first login',
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    next(error);
  }
});

/**
 * GET /api/admin/doctors
 * List all doctors (admin only)
 */
router.get('/doctors', async (req, res, next) => {
  try {
    const doctors = await User.find({ role: 'doctor' }).select('-password');
    res.json({
      count: doctors.length,
      doctors: doctors.map(publicUser),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/doctors/:id
 * Get specific doctor details (admin only)
 */
router.get('/doctors/:id', async (req, res, next) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    res.json({ doctor: publicUser(doctor) });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/admin/doctors/:id
 * Update doctor information (admin only)
 */
router.put('/doctors/:id', async (req, res, next) => {
  try {
    const { name, specialty, phone, experience, licenseNumber } = req.body;
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Update allowed fields
    if (name) doctor.name = name;
    if (specialty) doctor.specialty = specialty;
    if (phone) doctor.phone = phone;
    if (experience !== undefined) doctor.experience = experience;
    if (licenseNumber) doctor.licenseNumber = licenseNumber;

    await doctor.save();

    const profile = await Doctor.findOne({ userId: doctor._id });
    if (profile) {
      if (specialty) profile.specialization = specialty;
      if (experience !== undefined) profile.experience = experience || 0;
      await profile.save();
    } else {
      await ensureDoctorProfile(doctor);
    }

    res.json({
      message: 'Doctor updated successfully',
      doctor: publicUser(doctor),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/admin/doctors/:id
 * Delete a doctor account (admin only)
 */
router.delete('/doctors/:id', async (req, res, next) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    await Doctor.deleteOne({ userId: doctor._id });
    await doctor.deleteOne();

    res.json({ message: 'Doctor deleted successfully' });
  } catch (error) {
    next(error);
  }
});

const Appointment = require('../models/Appointment');

/**
 * GET /api/admin/appointments
 * Retrieve all hospital appointments for admin analytics and billing
 */
router.get('/appointments', async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('patientId', 'name email phone')
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name email' } })
      .sort({ createdAt: -1 });

    const serialized = appointments.map((apt) => ({
      id: apt._id,
      patientId: apt.patientId?._id,
      patientName: apt.patientId?.name || 'Patient',
      doctorId: apt.doctorId?._id,
      doctorName: apt.doctorId?.userId?.name || 'Dr. Specialist',
      specialization: apt.doctorId?.specialization || 'General',
      date: apt.date,
      timeSlot: apt.timeSlot,
      status: apt.status,
      consultationType: apt.consultationType || 'In-Person',
      notes: apt.notes,
      createdAt: apt.createdAt,
    }));

    res.json({ appointments: serialized });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
