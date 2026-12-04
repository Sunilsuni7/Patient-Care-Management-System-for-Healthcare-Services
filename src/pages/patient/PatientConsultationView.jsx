import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';

const API_URL = 'http://localhost:5000/api';

export default function PatientConsultationView() {
  const { appointmentId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [consultation, setConsultation] = useState(null);
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (appointmentId && token) {
      loadData();
    }
  }, [appointmentId, token]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      // ---------------------------------------------------------
      // 1. Fetch consultation for this appointment
      // ---------------------------------------------------------
      const consultRes = await fetch(
        `${API_URL}/consultations/appointment/${appointmentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const consultData = await consultRes.json().catch(() => ({}));

      if (consultRes.status === 404) {
        setConsultation(null);
        setPrescription(null);
        return;
      }

      if (!consultRes.ok) {
        throw new Error(
          consultData.message || 'Failed to load consultation details'
        );
      }

      const currentConsultation = consultData.consultation;

      setConsultation(currentConsultation);

      // ---------------------------------------------------------
      // 2. Fetch prescription belonging to this consultation
      // ---------------------------------------------------------
      if (currentConsultation?._id) {
        const rxRes = await fetch(
          `${API_URL}/prescriptions/consultation/${currentConsultation._id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (rxRes.ok) {
          const rxData = await rxRes.json();
          setPrescription(rxData.prescription || null);
        } else if (rxRes.status === 404) {
          // Consultation exists but doctor did not prescribe medicines.
          setPrescription(null);
        }
      }
    } catch (err) {
      console.error('Patient consultation loading error:', err);
      setError(err.message || 'Unable to load consultation details.');
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------
  // Print / Save as PDF
  // ---------------------------------------------------------
  const handlePrint = () => {
    window.print();
  };

  // ---------------------------------------------------------
  // Date formatter
  // ---------------------------------------------------------
  const formatDate = (dateValue) => {
    if (!dateValue) return 'N/A';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return 'N/A';
    }

    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // ---------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------
  if (loading) {
    return (
      <div className="container page-center">
        <div className="card empty-state">
          <p>Loading prescription and consultation details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="consultation-view-page">
      <div className="container">

        {/* =====================================================
            ACTION BAR
            Hidden when printing
        ====================================================== */}
        <div className="print-hide consultation-view-header">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/patient/appointments')}
          >
            ← Back to Appointments
          </button>

          <div className="header-actions">
            <Link
              to="/patient/prescriptions"
              className="btn btn-outline"
            >
              All My Prescriptions
            </Link>

            {prescription && (
              <Button
                variant="primary"
                onClick={handlePrint}
              >
                🖨️ Print / Save as PDF
              </Button>
            )}
          </div>
        </div>

        {/* =====================================================
            ERROR
        ====================================================== */}
        {error && (
          <div className="alert alert-error print-hide">
            {error}
          </div>
        )}

        {/* =====================================================
            NO CONSULTATION
        ====================================================== */}
        {!consultation ? (
          <div className="card empty-state">
            <h3>No Consultation Notes Yet</h3>

            <p>
              Your doctor has not recorded consultation details
              for this appointment yet.
            </p>

            <Link
              to="/patient/appointments"
              className="btn btn-primary"
              style={{ marginTop: '1rem' }}
            >
              Return to Appointments
            </Link>
          </div>
        ) : (
          /* ===================================================
             PRINTABLE PRESCRIPTION
          ==================================================== */
          <div className="prescription-sheet card">

            {/* =================================================
                MEDICAL LETTERHEAD
            ================================================== */}
            <div className="rx-letterhead">

              <div className="rx-clinic-brand">

                <div className="rx-clinic-logo">
                  +
                </div>

                <div>
                  <h1 className="rx-clinic-name">
                    HealthCarePro Medical Center
                  </h1>

                  <p className="rx-clinic-sub">
                    Smart Healthcare & Specialist Consultation Clinic
                  </p>

                  <p className="rx-clinic-contact">
                    123 Wellness Blvd, Healthcare Hub
                    {' • '}
                    Tel: +91 98765 43210
                    {' • '}
                    info@healthcare.pro
                  </p>
                </div>

              </div>

              <div className="rx-meta-right">

                <div className="rx-badge">
                  Official E-Prescription
                </div>

                <div className="rx-date">
                  <strong>Date:</strong>{' '}
                  {formatDate(
                    consultation.consultationDate ||
                    consultation.createdAt
                  )}
                </div>

                <div className="rx-id">
                  <strong>Ref #:</strong>{' '}
                  {consultation._id
                    ? consultation._id
                        .slice(-8)
                        .toUpperCase()
                    : 'N/A'}
                </div>

              </div>

            </div>

            <hr className="rx-divider" />

            {/* =================================================
                DOCTOR + PATIENT INFORMATION
            ================================================== */}
            <div className="rx-details-grid">

              {/* Doctor */}
              <div className="rx-party-box">

                <span className="rx-party-label">
                  DOCTOR DETAILS
                </span>

                <h3 className="rx-party-name">
                  Dr.{' '}
                  {consultation.doctorId?.name ||
                    'Specialist'}
                </h3>

                <p className="rx-party-meta">
                  Email:{' '}
                  {consultation.doctorId?.email ||
                    'N/A'}
                </p>

                <p className="rx-party-meta">
                  Department: General & Specialized Medicine
                </p>

              </div>

              {/* Patient */}
              <div className="rx-party-box">

                <span className="rx-party-label">
                  PATIENT DETAILS
                </span>

                <h3 className="rx-party-name">
                  {consultation.patientId?.name ||
                    user?.name ||
                    'Patient'}
                </h3>

                <p className="rx-party-meta">
                  Email:{' '}
                  {consultation.patientId?.email ||
                    user?.email ||
                    'N/A'}
                </p>

                <p className="rx-party-meta">
                  Phone:{' '}
                  {consultation.patientId?.phone ||
                    user?.phone ||
                    'N/A'}
                </p>

              </div>

            </div>

            {/* =================================================
                CLINICAL ASSESSMENT
            ================================================== */}
            <div className="rx-clinical-section">

              <div className="rx-section-title">
                Clinical Assessment
              </div>

              <div className="rx-clinical-grid">

                <div className="rx-clinical-item">

                  <strong>
                    Chief Complaints / Symptoms:
                  </strong>

                  <p>
                    {consultation.symptoms ||
                      'None recorded'}
                  </p>

                </div>

                <div className="rx-clinical-item">

                  <strong>
                    Diagnosis:
                  </strong>

                  <p className="rx-diagnosis-text">
                    {consultation.diagnosis ||
                      'Clinical evaluation completed'}
                  </p>

                </div>

              </div>

              {/* Doctor's advice */}
              {consultation.notes && (
                <div className="rx-clinical-notes">

                  <strong>
                    Doctor's Advice & Instructions:
                  </strong>

                  <p>
                    {consultation.notes}
                  </p>

                </div>
              )}

            </div>

            {/* =================================================
                PRESCRIPTION
            ================================================== */}
            <div className="rx-prescription-section">

              <div className="rx-symbol-row">

                <span className="rx-symbol">
                  ℞
                </span>

                <span className="rx-symbol-label">
                  Medications & Prescription Schedule
                </span>

              </div>

              {!prescription ||
              !Array.isArray(prescription.medicines) ||
              prescription.medicines.length === 0 ? (

                <div className="rx-no-medicines">
                  <p className="text-muted">
                    No medicines were prescribed for this visit.
                  </p>
                </div>

              ) : (

                <div className="rx-table-wrapper">

                  <table className="rx-table">

                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Medicine Name</th>
                        <th>Dosage</th>
                        <th>Frequency</th>
                        <th>Duration</th>
                        <th>Instructions</th>
                      </tr>
                    </thead>

                    <tbody>

                      {prescription.medicines.map(
                        (medicine, index) => (
                          <tr
                            key={
                              medicine._id ||
                              `${medicine.name}-${index}`
                            }
                          >

                            <td>
                              {index + 1}
                            </td>

                            <td className="med-name">
                              <strong>
                                {medicine.name ||
                                  'Unnamed medicine'}
                              </strong>
                            </td>

                            <td>
                              {medicine.dosage ||
                                'As prescribed'}
                            </td>

                            <td>
                              <span className="frequency-tag">
                                {medicine.frequency ||
                                  'As advised'}
                              </span>
                            </td>

                            <td>
                              {medicine.duration ||
                                'As advised'}
                            </td>

                            <td className="med-instructions">
                              {medicine.instructions ||
                                'As advised'}
                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>
              )}

            </div>

            {/* =================================================
                FOOTER + DOCTOR SIGNATURE
            ================================================== */}
            <div className="rx-footer">

              <div className="rx-disclaimer">

                <p>
                  This is a computer-generated medical
                  prescription issued via the HealthCarePro
                  Smart Management System.
                </p>

                <p>
                  Please take medications exactly as
                  prescribed. Consult your physician in case
                  of adverse reactions.
                </p>

              </div>

              <div className="rx-signature-box">

                <div className="signature-line"></div>

                <p className="signature-title">
                  Authorized Signature
                </p>

                <p className="signature-doctor">
                  Dr.{' '}
                  {consultation.doctorId?.name ||
                    'Treating Physician'}
                </p>

              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}

