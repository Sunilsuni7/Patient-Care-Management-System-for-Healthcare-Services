
const express = require('express');
const Consultation = require('../models/Consultation');
const Appointment = require('../models/Appointment');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();


//CREATE CONSULTATION Doctor only 
router.post('/', protect, authorize('doctor'), async (req, res, next) => {
  try {
    const {
      appointmentId,
      symptoms,
      diagnosis,
      notes,
    } = req.body;

    // Validate appointment ID
    if (!appointmentId) {
      return res.status(400).json({
        message: 'Appointment ID is required',
      });
    }

    // Find appointment
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found',
      });
    }

    // Find the logged-in doctor's Doctor profile
    const Doctor = require('../models/Doctor');

    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor profile not found',
      });
    }

    // Make sure the appointment belongs to this doctor
    if (!doctor._id.equals(appointment.doctorId)) {
      return res.status(403).json({
        message: 'This appointment is not assigned to you',
      });
    }

    // Only completed appointments should have consultations
    if (appointment.status !== 'Completed') {
      return res.status(400).json({
        message: 'Consultation can only be created for a completed appointment',
      });
    }

    // Prevent duplicate consultation
    const existingConsultation = await Consultation.findOne({
      appointmentId: appointment._id,
    });

    if (existingConsultation) {
      return res.status(409).json({
        message: 'Consultation already exists for this appointment',
        consultation: existingConsultation,
      });
    }

    // Create consultation
    const consultation = await Consultation.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: req.user._id,
      symptoms: symptoms || '',
      diagnosis: diagnosis || '',
      notes: notes || '',
    });

    res.status(201).json({
      message: 'Consultation created successfully',
      consultation,
    });
  } catch (error) {
    next(error);
  }
});


/*
 * GET CONSULTATION FOR AN APPOINTMENT
 *
 * Doctor or patient
 *
 * GET /api/consultations/appointment/:appointmentId
 */
router.get(
  '/appointment/:appointmentId',
  protect,
  authorize('doctor', 'patient'),
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findById(
        req.params.appointmentId
      );

      if (!appointment) {
        return res.status(404).json({
          message: 'Appointment not found',
        });
      }

      // Patient authorization
      if (req.user.role === 'patient') {
        if (!appointment.patientId.equals(req.user._id)) {
          return res.status(403).json({
            message: 'You are not authorized to view this consultation',
          });
        }
      }

      // Doctor authorization
      if (req.user.role === 'doctor') {
        const Doctor = require('../models/Doctor');

        const doctor = await Doctor.findOne({
          userId: req.user._id,
        });

        if (!doctor || !doctor._id.equals(appointment.doctorId)) {
          return res.status(403).json({
            message: 'You are not authorized to view this consultation',
          });
        }
      }

      const consultation = await Consultation.findOne({
        appointmentId: appointment._id,
      })
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name email');

      if (!consultation) {
        return res.status(404).json({
          message: 'Consultation not found',
        });
      }

      res.json({
        consultation,
      });
    } catch (error) {
      next(error);
    }
  }
);


/*
 * UPDATE CONSULTATION
 * Doctor only
 *
 * PUT /api/consultations/:id
 */
router.put('/:id', protect, authorize('doctor'), async (req, res, next) => {
  try {
    const {
      symptoms,
      diagnosis,
      notes,
    } = req.body;

    const consultation = await Consultation.findById(req.params.id);

    if (!consultation) {
      return res.status(404).json({
        message: 'Consultation not found',
      });
    }

    // Only the doctor who created the consultation can update it
    if (!consultation.doctorId.equals(req.user._id)) {
      return res.status(403).json({
        message: 'You are not authorized to update this consultation',
      });
    }

    if (symptoms !== undefined) {
      consultation.symptoms = symptoms;
    }

    if (diagnosis !== undefined) {
      consultation.diagnosis = diagnosis;
    }

    if (notes !== undefined) {
      consultation.notes = notes;
    }

    await consultation.save();

    res.json({
      message: 'Consultation updated successfully',
      consultation,
    });
  } catch (error) {
    next(error);
  }
});


module.exports = router;

