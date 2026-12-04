import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const API_URL = 'http://localhost:5000/api';

const emptyMedicine = {
  name: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
};

const CHIP_OPTIONS = {
  dosage: ['250 mg', '500 mg', '650 mg', '1 tablet', '2 tablets'],
  frequency: [
    'Once daily',
    'Twice daily',
    'Three times daily',
    'Every 6 hours',
    'As needed',
  ],
  duration: [
    '3 days',
    '5 days',
    '7 days',
    '10 days',
    '14 days',
  ],
  instructions: [
    'Before food',
    'After food',
    'With water',
    'At bedtime',
    'After meals',
  ],
};

export default function DoctorConsultation() {
  const { appointmentId } = useParams();
  const { token, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const appointment = location.state?.appointment;

  // Consultation state
  const [consultation, setConsultation] = useState(null);
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');

  // Prescription state
  const [prescription, setPrescription] = useState(null);
  const [medicines, setMedicines] = useState([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [savingConsultation, setSavingConsultation] = useState(false);
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (token && appointmentId) {
      loadConsultation();
    }
  }, [appointmentId, token]);

  /*
   * Load consultation for this appointment.
   */
  const loadConsultation = async () => {
    try {
      setLoading(true);
      setError('');
      setMessage('');

      const response = await fetch(
        `${API_URL}/consultations/appointment/${appointmentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 404) {
        setConsultation(null);
        setPrescription(null);
        setMedicines([]);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to load consultation'
        );
      }

      const existingConsultation = data.consultation;

      setConsultation(existingConsultation);
      setSymptoms(existingConsultation.symptoms || '');
      setDiagnosis(existingConsultation.diagnosis || '');
      setNotes(existingConsultation.notes || '');

      if (existingConsultation?._id) {
        await loadPrescription(existingConsultation._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /*
   * Load prescription for consultation.
   */
  const loadPrescription = async (consultationId) => {
    try {
      const response = await fetch(
        `${API_URL}/prescriptions/consultation/${consultationId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 404) {
        setPrescription(null);
        setMedicines([]);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to load prescription'
        );
      }

      setPrescription(data.prescription);
      setMedicines(data.prescription?.medicines || []);
    } catch (err) {
      setError(err.message);
    }
  };

  /*
   * Save or update consultation.
   */
  const handleConsultationSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setMessage('');
    setSavingConsultation(true);

    try {
      let response;

      if (consultation) {
        response = await fetch(
          `${API_URL}/consultations/${consultation._id}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              symptoms,
              diagnosis,
              notes,
            }),
          }
        );
      } else {
        response = await fetch(`${API_URL}/consultations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            appointmentId,
            symptoms,
            diagnosis,
            notes,
          }),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to save consultation'
        );
      }

      setConsultation(data.consultation);

      setMessage(
        consultation
          ? 'Consultation updated successfully.'
          : 'Consultation created successfully.'
      );

      if (data.consultation?._id) {
        await loadPrescription(data.consultation._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingConsultation(false);
    }
  };

  /*
   * Add medicine.
   */
  const addMedicine = () => {
    setMedicines((current) => [
      ...current,
      { ...emptyMedicine },
    ]);
  };

  /*
   * Remove medicine.
   */
  const removeMedicine = (index) => {
    setMedicines((current) =>
      current.filter(
        (_, medicineIndex) => medicineIndex !== index
      )
    );
  };

  /*
   * Update medicine field.
   */
  const updateMedicine = (index, field, value) => {
    setMedicines((current) =>
      current.map((medicine, medicineIndex) =>
        medicineIndex === index
          ? {
              ...medicine,
              [field]: value,
            }
          : medicine
      )
    );
  };

  /*
   * Apply quick-selection chip.
   */
  const applyChip = (index, field, value) => {
    updateMedicine(index, field, value);
  };

  /*
   * Save or update prescription.
   */
  const handlePrescriptionSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setMessage('');

    if (!consultation) {
      setError(
        'Please save the consultation before creating a prescription.'
      );
      return;
    }

    if (medicines.length === 0) {
      setError('Please add at least one medicine.');
      return;
    }

    const incompleteMedicine = medicines.some(
      (medicine) =>
        !medicine.name?.trim() ||
        !medicine.dosage?.trim() ||
        !medicine.frequency?.trim() ||
        !medicine.duration?.trim()
    );

    if (incompleteMedicine) {
      setError(
        'Please fill in name, dosage, frequency and duration for every medicine.'
      );
      return;
    }

    setSavingPrescription(true);

    try {
      let response;

      if (prescription) {
        response = await fetch(
          `${API_URL}/prescriptions/${prescription._id}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              medicines,
            }),
          }
        );
      } else {
        response = await fetch(`${API_URL}/prescriptions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            consultationId: consultation._id,
            medicines,
          }),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to save prescription'
        );
      }

      setPrescription(data.prescription);
      setMedicines(data.prescription?.medicines || []);

      setMessage(
        prescription
          ? 'Prescription updated successfully.'
          : 'Prescription created successfully.'
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPrescription(false);
    }
  };

  /*
   * Print prescription.
   */
  const handlePrint = () => {
    window.print();
  };

  /*
   * Format date for prescription.
   */
  const formatDate = (value) => {
    if (!value) return new Date().toLocaleDateString('en-IN');

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  /*
   * Loading screen.
   */
  if (loading) {
    return (
      <div className="container">
        <div className="page-header">
          <h1>Consultation</h1>
          <p>Loading consultation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="appointments-page doctor-consultation-page">
      <div className="container">

        {/* =====================================================
            PAGE HEADER
        ====================================================== */}
        <div className="page-header consultation-toolbar print-hide">

          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                navigate('/doctor/appointments')
              }
            >
              ← Back to Appointments
            </button>

            <h1>Patient Consultation</h1>

            <p>
              Manage clinical assessment, consultation and
              prescription.
            </p>
          </div>

          <div className="toolbar-actions">
            {prescription && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setShowPreview((current) => !current)
                }
              >
                {showPreview
                  ? 'Hide Preview'
                  : 'Preview Prescription'}
              </button>
            )}

            {prescription && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePrint}
              >
                🖨 Print / Save PDF
              </button>
            )}
          </div>
        </div>

        {/* =====================================================
            MESSAGES
        ====================================================== */}
        {error && (
          <div className="error-message print-hide">
            {error}
          </div>
        )}

        {message && (
          <div className="success-message print-hide">
            {message}
          </div>
        )}

        {/* =====================================================
            PATIENT CLINICAL CARD
        ====================================================== */}
        {appointment && (
          <div className="card clinical-patient-card print-hide">

            <div className="patient-avatar">
              👤
            </div>

            <div className="patient-main">
              <span className="clinical-label">
                Patient
              </span>

              <h2>
                {appointment.patientName || 'Patient'}
              </h2>

              <div className="patient-meta">
                <span>
                  📅 {appointment.date || 'Date not available'}
                </span>

                <span>
                  🕐 {appointment.timeSlot || 'Time not available'}
                </span>

                <span>
                  📋 {appointment.status || 'Appointment'}
                </span>
              </div>
            </div>

            <div className="clinical-status">
              {appointment.status || 'Consultation'}
            </div>
          </div>
        )}

        {/* =====================================================
            CONSULTATION FORM
        ====================================================== */}
        <form
          className="card clinical-form print-hide"
          onSubmit={handleConsultationSubmit}
        >

          <div className="section-header">
            <div>
              <span className="clinical-label">
                Clinical Assessment
              </span>

              <h2>
                {consultation
                  ? 'Consultation Details'
                  : 'Create Consultation'}
              </h2>

              <p>
                Record the patient's symptoms, diagnosis and
                doctor's advice.
              </p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="symptoms">
              Symptoms / Chief Complaint
            </label>

            <textarea
              id="symptoms"
              value={symptoms}
              onChange={(e) =>
                setSymptoms(e.target.value)
              }
              placeholder="Enter patient's symptoms or chief complaint..."
              rows="4"
            />
          </div>

          <div className="form-group">
            <label htmlFor="diagnosis">
              Clinical Diagnosis
            </label>

            <textarea
              id="diagnosis"
              value={diagnosis}
              onChange={(e) =>
                setDiagnosis(e.target.value)
              }
              placeholder="Enter clinical diagnosis..."
              rows="4"
            />
          </div>

          <div className="form-group">
            <label htmlFor="notes">
              Doctor's Advice / Notes
            </label>

            <textarea
              id="notes"
              value={notes}
              onChange={(e) =>
                setNotes(e.target.value)
              }
              placeholder="Enter doctor's advice, follow-up instructions or additional notes..."
              rows="5"
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingConsultation}
            >
              {savingConsultation
                ? 'Saving...'
                : consultation
                ? 'Update Consultation'
                : 'Save Consultation'}
            </button>
          </div>
        </form>

        {/* =====================================================
            PRESCRIPTION FORM
        ====================================================== */}
        {consultation && (
          <form
            className="card prescription-section print-hide"
            onSubmit={handlePrescriptionSubmit}
          >

            <div className="section-header">
              <div>
                <span className="clinical-label">
                  Medication
                </span>

                <h2>
                  {prescription
                    ? 'Prescription'
                    : 'Create Prescription'}
                </h2>

                <p>
                  Add medicines and use quick selections to
                  complete the prescription faster.
                </p>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={addMedicine}
              >
                + Add Medicine
              </button>
            </div>

            {medicines.length === 0 && (
              <div className="empty-state">
                <p>
                  No medicines added yet.
                </p>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={addMedicine}
                >
                  + Add First Medicine
                </button>
              </div>
            )}

            {medicines.map((medicine, index) => (
              <div
                className="modern-medicine-card"
                key={medicine._id || index}
              >

                <div className="medicine-header">
                  <div>
                    <span className="medicine-number">
                      {index + 1}
                    </span>

                    <h3>
                      Medicine {index + 1}
                    </h3>
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() =>
                      removeMedicine(index)
                    }
                  >
                    Remove
                  </button>
                </div>

                {/* Medicine name */}
                <div className="form-group">
                  <label>
                    Medicine Name
                  </label>

                  <input
                    type="text"
                    value={medicine.name || ''}
                    onChange={(e) =>
                      updateMedicine(
                        index,
                        'name',
                        e.target.value
                      )
                    }
                    placeholder="e.g. Paracetamol"
                  />
                </div>

                {/* Dosage + Frequency */}
                <div className="form-row">

                  <div className="form-group">
                    <label>
                      Dosage
                    </label>

                    <input
                      type="text"
                      value={medicine.dosage || ''}
                      onChange={(e) =>
                        updateMedicine(
                          index,
                          'dosage',
                          e.target.value
                        )
                      }
                      placeholder="e.g. 500 mg"
                    />

                    <div className="quick-chips">
                      {CHIP_OPTIONS.dosage.map(
                        (option) => (
                          <button
                            type="button"
                            className="quick-chip"
                            key={option}
                            onClick={() =>
                              applyChip(
                                index,
                                'dosage',
                                option
                              )
                            }
                          >
                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>
                      Frequency
                    </label>

                    <input
                      type="text"
                      value={medicine.frequency || ''}
                      onChange={(e) =>
                        updateMedicine(
                          index,
                          'frequency',
                          e.target.value
                        )
                      }
                      placeholder="e.g. Twice daily"
                    />

                    <div className="quick-chips">
                      {CHIP_OPTIONS.frequency.map(
                        (option) => (
                          <button
                            type="button"
                            className="quick-chip"
                            key={option}
                            onClick={() =>
                              applyChip(
                                index,
                                'frequency',
                                option
                              )
                            }
                          >
                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Duration + Instructions */}
                <div className="form-row">

                  <div className="form-group">
                    <label>
                      Duration
                    </label>

                    <input
                      type="text"
                      value={medicine.duration || ''}
                      onChange={(e) =>
                        updateMedicine(
                          index,
                          'duration',
                          e.target.value
                        )
                      }
                      placeholder="e.g. 5 days"
                    />

                    <div className="quick-chips">
                      {CHIP_OPTIONS.duration.map(
                        (option) => (
                          <button
                            type="button"
                            className="quick-chip"
                            key={option}
                            onClick={() =>
                              applyChip(
                                index,
                                'duration',
                                option
                              )
                            }
                          >
                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>
                      Instructions
                    </label>

                    <input
                      type="text"
                      value={
                        medicine.instructions || ''
                      }
                      onChange={(e) =>
                        updateMedicine(
                          index,
                          'instructions',
                          e.target.value
                        )
                      }
                      placeholder="e.g. After food"
                    />

                    <div className="quick-chips">
                      {CHIP_OPTIONS.instructions.map(
                        (option) => (
                          <button
                            type="button"
                            className="quick-chip"
                            key={option}
                            onClick={() =>
                              applyChip(
                                index,
                                'instructions',
                                option
                              )
                            }
                          >
                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {medicines.length > 0 && (
              <div className="prescription-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addMedicine}
                >
                  + Add Medicine
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingPrescription}
                >
                  {savingPrescription
                    ? 'Saving...'
                    : prescription
                    ? 'Update Prescription'
                    : 'Save Prescription'}
                </button>

                {prescription && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      setShowPreview(true)
                    }
                  >
                    Preview Prescription
                  </button>
                )}
              </div>
            )}
          </form>
        )}

        {/* =====================================================
            PRINTABLE PRESCRIPTION
        ====================================================== */}
        {prescription && showPreview && (
          <section className="prescription-sheet card">

            {/* Letterhead */}
            <div className="rx-letterhead">

              <div className="rx-clinic-brand">

                <div className="rx-clinic-logo">
                  +
                </div>

                <div>
                  <h2 className="rx-clinic-name">
                    HealthCarePro
                  </h2>

                  <p className="rx-clinic-sub">
                    Smart Healthcare Management System
                  </p>

                  <p className="rx-clinic-contact">
                    Patient Care • Consultation • Prescription
                  </p>
                </div>

              </div>

              <div className="rx-meta-right">

                <strong>
                  PRESCRIPTION
                </strong>

                <p>
                  Date:{' '}
                  {formatDate(
                    prescription.createdAt ||
                      new Date()
                  )}
                </p>

                <p>
                  Consultation ID:{' '}
                  {consultation?._id || '-'}
                </p>

              </div>
            </div>

            <hr className="rx-divider" />

            {/* Patient / Doctor information */}
            <div className="rx-details-grid">

              <div className="rx-party-box">
                <span className="rx-party-label">
                  PATIENT
                </span>

                <h3 className="rx-party-name">
                  {appointment?.patientName ||
                    'Patient'}
                </h3>

                {appointment?.date && (
                  <p>
                    Appointment: {appointment.date}
                  </p>
                )}

                {appointment?.timeSlot && (
                  <p>
                    Time: {appointment.timeSlot}
                  </p>
                )}
              </div>

              <div className="rx-party-box">
                <span className="rx-party-label">
                  DOCTOR
                </span>

                <h3 className="rx-party-name">
                  {user?.name ||
                    appointment?.doctorName ||
                    'Doctor'}
                </h3>

                <p>
                  Healthcare Professional
                </p>
              </div>

            </div>

            {/* Clinical assessment */}
            <div className="rx-clinical-section">

              <div className="rx-section-title">
                Clinical Assessment
              </div>

              <div className="rx-clinical-grid">

                <div className="rx-clinical-item">
                  <span className="clinical-label">
                    Symptoms / Chief Complaint
                  </span>

                  <p>
                    {symptoms ||
                      'No symptoms recorded.'}
                  </p>
                </div>

                <div className="rx-clinical-item">
                  <span className="clinical-label">
                    Diagnosis
                  </span>

                  <p>
                    {diagnosis ||
                      'No diagnosis recorded.'}
                  </p>
                </div>

              </div>

              {notes && (
                <div className="rx-clinical-notes">
                  <span className="clinical-label">
                    Doctor's Advice
                  </span>

                  <p>
                    {notes}
                  </p>
                </div>
              )}

            </div>

            {/* Prescription */}
            <div className="rx-prescription-section">

              <div className="rx-symbol-row">

                <span className="rx-symbol">
                  ℞
                </span>

                <span className="rx-symbol-label">
                  Medication Schedule
                </span>

              </div>

              <table className="rx-table">

                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine</th>
                    <th>Dosage</th>
                    <th>Frequency</th>
                    <th>Duration</th>
                    <th>Instructions</th>
                  </tr>
                </thead>

                <tbody>
                  {medicines.map(
                    (medicine, index) => (
                      <tr
                        key={
                          medicine._id || index
                        }
                      >
                        <td>
                          {index + 1}
                        </td>

                        <td>
                          <strong>
                            {medicine.name}
                          </strong>
                        </td>

                        <td>
                          {medicine.dosage}
                        </td>

                        <td>
                          {medicine.frequency}
                        </td>

                        <td>
                          {medicine.duration}
                        </td>

                        <td>
                          {medicine.instructions ||
                            'As advised'}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>

              </table>
            </div>

            {/* Footer / signature */}
            <div className="rx-footer">

              <div>
                <p>
                  This prescription is generated through
                  HealthCarePro.
                </p>

                <p>
                  Please follow the doctor's instructions.
                </p>
              </div>

              <div className="rx-signature-box">

                <div className="signature-space">
                  <span>
                    {user?.name ||
                      appointment?.doctorName ||
                      'Doctor'}
                  </span>
                </div>

                <div className="signature-line" />

                <p className="signature-doctor">
                  {user?.name ||
                    appointment?.doctorName ||
                    'Doctor'}
                </p>

                <p className="signature-title">
                  Doctor's Signature
                </p>

              </div>

            </div>

          </section>
        )}

      </div>
    </div>
  );
}
