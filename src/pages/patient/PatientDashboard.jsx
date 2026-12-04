import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppointments } from '../../context/AppointmentContext';
import Card from '../../components/common/Card';
import StatusBadge from '../../components/common/StatusBadge';
import SmartMedicationSchedule from '../../components/patient/SmartMedicationSchedule';
import CarePlanWidget from '../../components/patient/CarePlanWidget';

export default function PatientDashboard() {
  const { user, token } = useAuth();
  const { getPatientAppointments } = useAppointments();
  const appointments = getPatientAppointments(user.id);

  const upcoming = appointments.filter(
    (apt) => apt.status === 'Pending' || apt.status === 'Confirmed'
  );
  const recent = appointments.slice(-3).reverse();

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Welcome back, {user.name}!</h1>
            <p>Your personalized health overview and active patient care dashboard.</p>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="dashboard-stats">
          <Card className="stat-card">
            <span className="stat-icon">&#128197;</span>
            <div>
              <h3>{upcoming.length}</h3>
              <p>Upcoming Appointments</p>
            </div>
          </Card>
          <Card className="stat-card">
            <span className="stat-icon">&#9989;</span>
            <div>
              <h3>{appointments.filter((a) => a.status === 'Completed').length}</h3>
              <p>Completed Visits</p>
            </div>
          </Card>
          <Card className="stat-card">
            <span className="stat-icon">&#128104;&#8205;&#9877;&#65039;</span>
            <div>
              <h3>{new Set(appointments.map((a) => a.doctorId)).size}</h3>
              <p>Doctors Visited</p>
            </div>
          </Card>
        </div>

        {/* Quick Actions Bar */}
        <div className="dashboard-actions">
          <Link to="/doctors" className="action-card">
            <span className="action-icon">&#128269;</span>
            <h3>Find & Book Doctors</h3>
            <p>Search specialists by name or department</p>
          </Link>
          <Link to="/patient/appointments" className="action-card">
            <span className="action-icon">&#128203;</span>
            <h3>My Appointments</h3>
            <p>View and manage all appointments</p>
          </Link>
          <Link to="/patient/prescriptions" className="action-card">
            <span className="action-icon">💊</span>
            <h3>My Prescriptions</h3>
            <p>Access and print digital prescriptions</p>
          </Link>
        </div>

        {/* Smart Medication Schedule & Food-Timing Alarm */}
        <div className="dashboard-section">
          <SmartMedicationSchedule token={token} />
        </div>

        {/* Personalized Care Plan & Follow-up Reminders */}
        <div className="dashboard-section">
          <CarePlanWidget token={token} />
        </div>

        {/* Recent Appointments */}
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Recent Appointments</h2>
            <Link to="/patient/appointments">View All</Link>
          </div>
          {recent.length === 0 ? (
            <Card className="empty-state">
              <p>No appointments yet. <Link to="/doctors">Book your first appointment</Link></p>
            </Card>
          ) : (
            <div className="recent-list">
              {recent.map((apt) => (
                <Card key={apt.id} className="recent-item">
                  <div className="recent-item-info">
                    <h4>{apt.doctorName}</h4>
                    <p>{apt.specialization} &bull; {apt.date} at {apt.timeSlot}</p>
                    <span className={`mode-badge ${apt.consultationType === 'Video' ? 'online' : 'offline'}`}>
                      {apt.consultationType === 'Video' ? '📹 Video' : '🏥 In-Person'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <StatusBadge status={apt.status} />
                    {apt.status === 'Confirmed' && apt.consultationType === 'Video' && (
                      <Link to={`/video-consultation/${apt.id}`} className="btn btn-sm btn-primary">
                        📹 Join Call
                      </Link>
                    )}
                    {apt.status === 'Completed' && (
                      <Link to={`/patient/consultation/${apt.id}`} className="btn btn-sm btn-outline">
                        View Rx
                      </Link>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Patient Profile */}
        <div className="dashboard-section">
          <h2>Your Patient Profile</h2>
          <Card className="profile-card">
            <div className="profile-grid">
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Phone:</strong> {user.phone}</div>
              <div><strong>Age:</strong> {user.age}</div>
              <div><strong>Gender:</strong> {user.gender}</div>
              <div><strong>Blood Group:</strong> {user.bloodGroup}</div>
              <div><strong>Address:</strong> {user.address}</div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
