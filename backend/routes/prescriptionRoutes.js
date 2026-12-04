const express = require('express');

const Prescription = require('../models/Prescription');
const Consultation = require('../models/Consultation');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');

const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();


/*
 * CREATE PRESCRIPTION
 *
 * Doctor only
 *
 * POST /api/prescriptions
 */
router.post(
  '/',
  protect,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const {
        consultationId,
        medicines,
      } = req.body;

      // Validate consultation ID
      if (!consultationId) {
        return res.status(400).json({
          message: 'Consultation ID is required',
        });
      }

      // Validate medicines
      if (!Array.isArray(medicines) || medicines.length === 0) {
        return res.status(400).json({
          message: 'At least one medicine is required',
        });
      }

      // Find consultation
      const consultation = await Consultation.findById(
        consultationId
      );

      if (!consultation) {
        return res.status(404).json({
          message: 'Consultation not found',
        });
      }

      // Make sure logged-in doctor owns this consultation
      if (!consultation.doctorId.equals(req.user._id)) {
        return res.status(403).json({
          message: 'You are not authorized to create a prescription for this consultation',
        });
      }

      // Find appointment connected to consultation
      const appointment = await Appointment.findById(
        consultation.appointmentId
      );

      if (!appointment) {
        return res.status(404).json({
          message: 'Appointment associated with consultation not found',
        });
      }

      // Find doctor profile
      const doctor = await Doctor.findOne({
        userId: req.user._id,
      });

      if (!doctor) {
        return res.status(404).json({
          message: 'Doctor profile not found',
        });
      }

      // Make sure appointment belongs to this doctor
      if (!doctor._id.equals(appointment.doctorId)) {
        return res.status(403).json({
          message: 'This appointment is not assigned to you',
        });
      }

      // Prevent duplicate prescription
      const existingPrescription =
        await Prescription.findOne({
          consultationId: consultation._id,
        });

      if (existingPrescription) {
        return res.status(409).json({
          message: 'Prescription already exists for this consultation',
          prescription: existingPrescription,
        });
      }

      // Create prescription
      const prescription = await Prescription.create({
        consultationId: consultation._id,
        appointmentId: consultation.appointmentId,
        patientId: consultation.patientId,
        doctorId: req.user._id,
        medicines,
      });

      res.status(201).json({
        message: 'Prescription created successfully',
        prescription,
      });
    } catch (error) {
      next(error);
    }
  }
);


/*
 * GET PRESCRIPTION FOR A CONSULTATION
 *
 * Doctor or patient
 *
 * GET /api/prescriptions/consultation/:consultationId
 */
router.get(
  '/consultation/:consultationId',
  protect,
  authorize('doctor', 'patient'),
  async (req, res, next) => {
    try {
      const consultation = await Consultation.findById(
        req.params.consultationId
      );

      if (!consultation) {
        return res.status(404).json({
          message: 'Consultation not found',
        });
      }

      // Patient authorization
      if (req.user.role === 'patient') {
        if (!consultation.patientId.equals(req.user._id)) {
          return res.status(403).json({
            message: 'You are not authorized to view this prescription',
          });
        }
      }

      // Doctor authorization
      if (req.user.role === 'doctor') {
        if (!consultation.doctorId.equals(req.user._id)) {
          return res.status(403).json({
            message: 'You are not authorized to view this prescription',
          });
        }
      }

      const prescription =
        await Prescription.findOne({
          consultationId: consultation._id,
        })
          .populate('patientId', 'name email phone')
          .populate('doctorId', 'name email')
          .populate('appointmentId')
          .populate('consultationId');

      if (!prescription) {
        return res.status(404).json({
          message: 'Prescription not found',
        });
      }

      res.json({
        prescription,
      });
    } catch (error) {
      next(error);
    }
  }
);


/*
 * GET ALL PRESCRIPTIONS FOR LOGGED-IN PATIENT
 *
 * Patient only
 *
 * GET /api/prescriptions/patient
 */
router.get(
  '/patient',
  protect,
  authorize('patient'),
  async (req, res, next) => {
    try {
      const prescriptions =
        await Prescription.find({
          patientId: req.user._id,
        })
          .sort({
            prescriptionDate: -1,
            createdAt: -1,
          })
          .populate('doctorId', 'name email')
          .populate('appointmentId')
          .populate('consultationId');

      res.json({
        prescriptions,
      });
    } catch (error) {
      next(error);
    }
  }
);


/*
 * GET ALL PRESCRIPTIONS FOR LOGGED-IN DOCTOR
 *
 * Doctor only
 *
 * GET /api/prescriptions/doctor
 */
router.get(
  '/doctor',
  protect,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const prescriptions =
        await Prescription.find({
          doctorId: req.user._id,
        })
          .sort({
            prescriptionDate: -1,
            createdAt: -1,
          })
          .populate('patientId', 'name email phone')
          .populate('appointmentId')
          .populate('consultationId');

      res.json({
        prescriptions,
      });
    } catch (error) {
      next(error);
    }
  }
);


/*
 * UPDATE PRESCRIPTION
 *
 * Doctor only
 *
 * PUT /api/prescriptions/:id
 */
router.put(
  '/:id',
  protect,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { medicines } = req.body;

      if (!Array.isArray(medicines) || medicines.length === 0) {
        return res.status(400).json({
          message: 'At least one medicine is required',
        });
      }

      const prescription =
        await Prescription.findById(req.params.id);

      if (!prescription) {
        return res.status(404).json({
          message: 'Prescription not found',
        });
      }

      // Only the doctor who created it can update it
      if (!prescription.doctorId.equals(req.user._id)) {
        return res.status(403).json({
          message: 'You are not authorized to update this prescription',
        });
      }

      prescription.medicines = medicines;

      await prescription.save();

      res.json({
        message: 'Prescription updated successfully',
        prescription,
      });
    } catch (error) {
      next(error);
    }
  }
);


module.exports = router;