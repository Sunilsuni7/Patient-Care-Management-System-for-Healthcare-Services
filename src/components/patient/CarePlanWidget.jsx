import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../common/Card';
import Button from '../common/Button';

const API_URL = 'http://localhost:5000/api';

export default function CarePlanWidget({ token }) {
  const navigate = useNavigate();
  const [latestConsultation, setLatestConsultation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetch(`${API_URL}/appointments/patient`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        const appointments = data?.appointments || [];
        const completed = appointments.filter((a) => a.status === 'Completed');
        if (completed.length > 0) {
          // Fetch consultation for the most recent completed appointment
          const latestApt = completed[0];
          try {
            const consultRes = await fetch(`${API_URL}/consultations/appointment/${latestApt.id}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (consultRes.ok) {
              const consultData = await consultRes.json();
              setLatestConsultation({
                ...consultData.consultation,
                doctorName: latestApt.doctorName,
                doctorId: latestApt.doctorId,
                specialization: latestApt.specialization,
                aptDate: latestApt.date,
              });
            }
          } catch {
            // Ignore if error
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <Card className="care-plan-card">
        <h3>🌱 Personalized Care Plan</h3>
        <p>Loading your medical care recommendations...</p>
      </Card>
    );
  }

  // Suitable empty placeholder for new patients with no completed consultation yet
  if (!latestConsultation) {
    return (
      <Card className="care-plan-card care-plan-empty-card">
        <div className="care-plan-empty-state">
          <div className="empty-plan-icon">🌱</div>
          <div className="empty-plan-text">
            <h3>Personalized Clinical Care Plan</h3>
            <p className="empty-plan-desc">
              No active care plan found yet. Your tailored clinical recommendations, doctor notes, diet guidelines, and follow-up schedule will automatically populate here after your first completed consultation.
            </p>
            <div className="empty-plan-action">
              <Link to="/doctors">
                <Button variant="primary" size="sm">
                  🔍 Find a Doctor & Book Consultation
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Determine dynamic follow-up date and countdown from doctor's advice
  const consultDateObj = new Date(latestConsultation.consultationDate || latestConsultation.createdAt || latestConsultation.aptDate);
  let followUpDays = 14;
  const notesText = (latestConsultation.notes || '').toLowerCase();
  const matchDays = notesText.match(/(\d+)\s*(days?|weeks?)/);
  if (matchDays) {
    const val = parseInt(matchDays[1], 10);
    if (matchDays[2].startsWith('week')) {
      followUpDays = val * 7;
    } else if (val > 0 && val <= 90) {
      followUpDays = val;
    }
  }

  const followUpDateObj = new Date(consultDateObj);
  followUpDateObj.setDate(consultDateObj.getDate() + followUpDays);
  followUpDateObj.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffTime = followUpDateObj.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let countdownBadgeClass = 'countdown-chip due_soon';
  let countdownText = `Due in ${daysRemaining} days`;
  if (daysRemaining > 1) {
    countdownText = `Due in ${daysRemaining} days`;
  } else if (daysRemaining === 1) {
    countdownBadgeClass = 'countdown-chip due_tomorrow';
    countdownText = 'Due Tomorrow';
  } else if (daysRemaining === 0) {
    countdownBadgeClass = 'countdown-chip due_today';
    countdownText = 'Due Today!';
  } else {
    countdownBadgeClass = 'countdown-chip overdue';
    countdownText = `Overdue by ${Math.abs(daysRemaining)} days`;
  }

  const formatFollowUpDate = followUpDateObj.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <Card className="care-plan-card">
      <div className="care-plan-header">
        <div>
          <span className="care-plan-badge">Doctor's Care Plan & Follow-Up</span>
          <h3>🌱 Personalized Clinical Care Plan</h3>
          <p className="care-plan-doctor">
            Prescribed by <strong>Dr. {latestConsultation.doctorName || 'Physician'}</strong> ({latestConsultation.specialization})
          </p>
        </div>

        <div className="followup-alert">
          <span className="followup-icon">🔔</span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <span className="followup-title">Recommended Follow-up</span>
              <span className={countdownBadgeClass}>⏳ {countdownText}</span>
            </div>
            <span className="followup-date">{formatFollowUpDate}</span>
          </div>
        </div>
      </div>

      <div className="care-plan-grid">
        <div className="care-plan-box diagnosis">
          <h4>🩺 Diagnosis & Assessment</h4>
          <p>{latestConsultation.diagnosis || 'Clinical evaluation completed'}</p>
        </div>

        <div className="care-plan-box advice">
          <h4>💡 Doctor's Guidance & Follow-up Advice</h4>
          <p>{latestConsultation.notes || `Please schedule a follow-up review in approximately ${followUpDays} days.`}</p>
        </div>

        <div className="care-plan-box lifestyle">
          <h4>🍏 Recommended Wellness Habits</h4>
          <ul>
            <li>💧 Drink 2.5 - 3 Liters of water daily</li>
            <li>😴 Ensure 7-8 hours of uninterrupted sleep</li>
            <li>🥗 Maintain balanced nutrition & take meds on time</li>
            <li>⚠️ Contact clinic immediately if symptoms worsen</li>
          </ul>
        </div>
      </div>

      <div className="care-plan-actions">
        <Button
          variant="primary"
          onClick={() => navigate(`/doctors/${latestConsultation.doctorId}/book`)}
        >
          📅 1-Click Book Recommended Follow-Up Appointment
        </Button>
        <Link to={`/patient/consultation/${latestConsultation.appointmentId}`} className="btn btn-outline">
          📄 View Full E-Prescription
        </Link>
      </div>
    </Card>
  );
}
