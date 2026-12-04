
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppointments } from '../../context/AppointmentContext';
import Card from '../../components/common/Card';
import StatusBadge from '../../components/common/StatusBadge';
import ChangePassword from '../../components/common/ChangePassword';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { getDoctorAppointments } = useAppointments();

  const [showPasswordChange, setShowPasswordChange] = useState(
    user?.isPasswordChanged === false
  );

  const appointments = getDoctorAppointments(user.id);

  const handlePasswordChanged = () => {
    setShowPasswordChange(false);
    window.location.reload();
  };

  const today = new Date().toISOString().split('T')[0];

  const todayAppointments = appointments.filter(
    (apt) => apt.date === today && apt.status !== 'Cancelled'
  );

  const pending = appointments.filter(
    (apt) => apt.status === 'Pending'
  );

  const completed = appointments.filter(
    (apt) => apt.status === 'Completed'
  );

  return (
    <>
      {showPasswordChange && (
        <ChangePassword
          onSuccess={handlePasswordChanged}
          isRequired={true}
        />
      )}

      <div className="dashboard-page">
        <div className="container">

          {/* Dashboard Header */}
          <div className="dashboard-header">
            <div>
              <h1>Welcome, {user.name}!</h1>
              <p>
                {user.specialty || user.specialization} &bull; Doctor Portal
              </p>
            </div>
          </div>

          {/* Dashboard Statistics */}
          <div className="dashboard-stats">

            <Card className="stat-card">
              <span className="stat-icon">&#128197;</span>
              <div>
                <h3>{todayAppointments.length}</h3>
                <p>Today&apos;s Appointments</p>
              </div>
            </Card>

            <Card className="stat-card">
              <span className="stat-icon">&#9203;</span>
              <div>
                <h3>{pending.length}</h3>
                <p>Pending Confirmation</p>
              </div>
            </Card>

            <Card className="stat-card">
              <span className="stat-icon">&#9989;</span>
              <div>
                <h3>{completed.length}</h3>
                <p>Completed</p>
              </div>
            </Card>

            <Card className="stat-card">
              <span className="stat-icon">&#128203;</span>
              <div>
                <h3>{appointments.length}</h3>
                <p>Total Appointments</p>
              </div>
            </Card>

          </div>

          {/* Dashboard Actions */}
          <div className="dashboard-actions">
            <Link
              to="/doctor/appointments"
              className="action-card"
            >
              <span className="action-icon">&#128203;</span>
              <h3>Manage Appointments</h3>
              <p>View, confirm, and update appointment status</p>
            </Link>
          </div>

          {/* Today's Schedule */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>Today&apos;s Schedule</h2>
              <Link to="/doctor/appointments">
                View All
              </Link>
            </div>

            {todayAppointments.length === 0 ? (
              <Card className="empty-state">
                <p>No appointments scheduled for today.</p>
              </Card>
            ) : (
              <div className="recent-list">
                {todayAppointments.map((apt) => (
                  <Card
                    key={apt.id}
                    className="recent-item"
                  >
                    <div className="recent-item-info">
                      <h4>{apt.patientName}</h4>
                      <p>
                        {apt.timeSlot} &bull;{' '}
                        {apt.symptoms || 'General consultation'}
                      </p>
                      <span className={`mode-badge ${apt.consultationType === 'Video' ? 'online' : 'offline'}`}>
                        {apt.consultationType === 'Video' ? '📹 Video Telehealth' : '🏥 In-Person Clinic'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <StatusBadge status={apt.status} />
                      {apt.status === 'Confirmed' && apt.consultationType === 'Video' && (
                        <Link to={`/video-consultation/${apt.id}`} className="btn btn-sm btn-primary">
                          📹 Start Video
                        </Link>
                      )}
                      {apt.status === 'Confirmed' && (
                        <Link to={`/doctor/consultation/${apt.id}`} className="btn btn-sm btn-outline">
                          ✍️ Write Rx
                        </Link>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Pending Confirmations */}
          {pending.length > 0 && (
            <div className="dashboard-section">
              <div className="section-header">
                <h2>Pending Confirmations</h2>
              </div>

              <div className="recent-list">
                {pending.slice(0, 5).map((apt) => (
                  <Card
                    key={apt.id}
                    className="recent-item"
                  >
                    <div className="recent-item-info">
                      <h4>{apt.patientName}</h4>
                      <p>
                        {apt.date} at {apt.timeSlot}
                      </p>
                    </div>

                    <StatusBadge status={apt.status} />
                  </Card>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}