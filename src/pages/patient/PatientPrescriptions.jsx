
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

const API_URL = 'http://localhost:5000/api';

export default function PatientPrescriptions() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (token) {
      loadPrescriptions();
    }
  }, [token]);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch(`${API_URL}/prescriptions/patient`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || 'Failed to fetch prescriptions'
        );
      }

      setPrescriptions(data.prescriptions || []);
    } catch (err) {
      console.error('Load prescriptions error:', err);
      setError(err.message || 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      return prescriptions;
    }

    return prescriptions.filter((rx) => {
      const doctorName = (
        rx.doctorId?.name ||
        rx.doctor?.name ||
        ''
      ).toLowerCase();

      const medicineNames = (rx.medicines || [])
        .map((medicine) => medicine.name || '')
        .join(' ')
        .toLowerCase();

      const diagnosis = (
        rx.consultationId?.diagnosis ||
        ''
      ).toLowerCase();

      return (
        doctorName.includes(term) ||
        medicineNames.includes(term) ||
        diagnosis.includes(term)
      );
    });
  }, [prescriptions, searchTerm]);

  const formatDate = (dateValue) => {
    if (!dateValue) {
      return 'Date unavailable';
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getAppointmentId = (rx) => {
    /*
      Depending on the backend population,
      appointmentId may be available directly
      or through the consultation.
    */

    return (
      rx.appointmentId?._id ||
      rx.appointmentId ||
      rx.consultationId?.appointmentId?._id ||
      rx.consultationId?.appointmentId ||
      null
    );
  };

  const handleViewPrescription = (rx) => {
    const appointmentId = getAppointmentId(rx);

    if (!appointmentId) {
      setError(
        'Unable to open this prescription because its appointment could not be identified.'
      );
      return;
    }

    navigate(`/patient/consultation/${appointmentId}`);
  };

  return (
    <div className="prescriptions-page">
      <div className="container">

        {/* Page Header */}
        <div className="page-header">
          <h1>My Prescriptions</h1>
          <p>
            View, manage and print your digital medical prescriptions
          </p>
        </div>

        {/* Search */}
        <div
          className="doctor-search"
          style={{ marginBottom: '1.5rem' }}
        >
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>

            <input
              type="text"
              className="search-input"
              placeholder="Search by doctor, medicine or diagnosis..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <p className="results-count">
            Loading your prescriptions...
          </p>
        ) : filtered.length === 0 ? (

          /* Empty State */
          <Card className="empty-state">
            <h3>No Prescriptions Found</h3>

            <p>
              {searchTerm
                ? 'No prescriptions match your search query.'
                : 'You have no prescriptions on record yet.'}
            </p>

            <Link to="/patient/appointments">
              <Button style={{ marginTop: '1rem' }}>
                View Appointments
              </Button>
            </Link>
          </Card>

        ) : (

          /* Prescription List */
          <div className="prescriptions-grid">

            {filtered.map((rx) => {
              const doctorName =
                rx.doctorId?.name ||
                rx.doctor?.name ||
                'Treating Physician';

              const medicineCount =
                rx.medicines?.length || 0;

              const prescriptionDate =
                rx.prescriptionDate ||
                rx.createdAt ||
                rx.updatedAt;

              return (
                <Card
                  key={rx._id}
                  className="rx-card"
                >

                  {/* Card Header */}
                  <div className="rx-card-header">

                    <div>
                      <span className="rx-badge">
                        Prescription
                      </span>

                      <h3 className="rx-card-doctor">
                        Dr. {doctorName}
                      </h3>

                      <p className="rx-card-date">
                        Issued on:{' '}
                        {formatDate(prescriptionDate)}
                      </p>
                    </div>

                    <div className="rx-pill-count">
                      <span>
                        💊 {medicineCount} Meds
                      </span>
                    </div>

                  </div>

                  {/* Card Body */}
                  <div className="rx-card-body">

                    <div className="rx-meds-summary">

                      <strong>
                        Prescribed Medications:
                      </strong>

                      <div className="rx-chips-row">

                        {(rx.medicines || []).map(
                          (medicine, index) => (
                            <span
                              key={
                                medicine._id || index
                              }
                              className="rx-med-chip"
                            >
                              {medicine.name || 'Medicine'}

                              {medicine.dosage
                                ? ` (${medicine.dosage})`
                                : ''}
                            </span>
                          )
                        )}

                      </div>

                    </div>

                    {/* Diagnosis preview */}
                    {rx.consultationId?.diagnosis && (
                      <div
                        className="rx-diagnosis-preview"
                        style={{
                          marginTop: '1rem',
                        }}
                      >
                        <strong>
                          Diagnosis:
                        </strong>

                        <p
                          style={{
                            margin:
                              '0.35rem 0 0',
                          }}
                        >
                          {
                            rx.consultationId
                              .diagnosis
                          }
                        </p>
                      </div>
                    )}

                  </div>

                  {/* Card Actions */}
                  <div className="rx-card-actions">

                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() =>
                        handleViewPrescription(rx)
                      }
                    >
                      📄 View & Print Prescription
                    </Button>

                  </div>

                </Card>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}

