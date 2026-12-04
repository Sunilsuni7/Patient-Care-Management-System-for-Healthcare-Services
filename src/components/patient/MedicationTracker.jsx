import { useState, useEffect } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';

const API_URL = 'http://localhost:5000/api';

export default function MedicationTracker({ token }) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Storage key per date: pill_tracker_YYYY-MM-DD
  const todayStr = new Date().toISOString().slice(0, 10);
  const [takenState, setTakenState] = useState(() => {
    try {
      const saved = localStorage.getItem(`pill_tracker_${todayStr}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/prescriptions/patient`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setPrescriptions(data.prescriptions || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  const togglePillTaken = (pillId) => {
    setTakenState((prev) => {
      const updated = { ...prev, [pillId]: !prev[pillId] };
      localStorage.setItem(`pill_tracker_${todayStr}`, JSON.stringify(updated));
      return updated;
    });
  };

  // Flatten active prescribed medicines
  const allMeds = [];
  prescriptions.forEach((rx) => {
    (rx.medicines || []).forEach((med, idx) => {
      allMeds.push({
        id: `${rx._id}_${idx}`,
        name: med.name,
        dosage: med.dosage,
        frequency: med.frequency,
        duration: med.duration,
        instructions: med.instructions,
        doctorName: rx.doctorId?.name || 'Physician',
      });
    });
  });

  // Calculate adherence
  const totalPills = allMeds.length;
  const takenCount = allMeds.filter((m) => takenState[m.id]).length;
  const adherencePct = totalPills > 0 ? Math.round((takenCount / totalPills) * 100) : 0;

  const formatDate = () => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Card className="medication-tracker-card">
        <h3>Daily Medication Schedule</h3>
        <p>Loading active medications...</p>
      </Card>
    );
  }

  if (allMeds.length === 0) {
    return (
      <Card className="medication-tracker-card">
        <div className="section-header">
          <div>
            <h3>💊 Daily Medication Schedule</h3>
            <p>Today is {formatDate()}</p>
          </div>
        </div>
        <div className="empty-state" style={{ padding: '1.5rem 0' }}>
          <p>No active prescribed medications for today.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="medication-tracker-card">
      <div className="tracker-header">
        <div>
          <h3>💊 Daily Medication Schedule & Pill Tracker</h3>
          <p className="tracker-date">Today, {formatDate()}</p>
        </div>

        <div className="adherence-badge">
          <span className="adherence-label">Adherence</span>
          <span className="adherence-value">{adherencePct}%</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="tracker-progress-wrapper">
        <div className="tracker-progress-bar" style={{ width: `${adherencePct}%` }} />
      </div>
      <div className="tracker-stats-text">
        <span>{takenCount} of {totalPills} doses taken today</span>
        {adherencePct === 100 && <span className="perfect-score-badge">🎉 All Doses Completed!</span>}
      </div>

      {/* Medication List */}
      <div className="pills-list">
        {allMeds.map((med) => {
          const isTaken = Boolean(takenState[med.id]);
          return (
            <div key={med.id} className={`pill-item ${isTaken ? 'taken' : ''}`}>
              <div className="pill-info">
                <span className="pill-icon">{isTaken ? '✅' : '💊'}</span>
                <div>
                  <h4 className="pill-name">{med.name} <span className="pill-dosage">{med.dosage}</span></h4>
                  <p className="pill-instructions">
                    📅 {med.frequency} • 💡 {med.instructions || 'As advised'}
                  </p>
                  <span className="pill-doctor">Prescribed by Dr. {med.doctorName}</span>
                </div>
              </div>

              <Button
                variant={isTaken ? 'outline' : 'primary'}
                size="sm"
                onClick={() => togglePillTaken(med.id)}
              >
                {isTaken ? 'Taken ✓' : 'Mark as Taken'}
              </Button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
