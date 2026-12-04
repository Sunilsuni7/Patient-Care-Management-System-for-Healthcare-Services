import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMedication } from '../../context/MedicationContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Medication & Notification Context (Follow-Up Reminders Only)
  const { unreadCount, followUpReminders, dismissFollowUpReminder } = useMedication();

  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="container header-content">
        <Link to="/" className="logo">
          <span className="logo-icon">+</span>
          <span className="logo-text">HealthCare<span className="logo-accent">Pro</span></span>
        </Link>

        <nav className="nav">
          {user?.role === 'patient' && (
            <>
              <Link to="/patient/dashboard">Dashboard</Link>
              <Link to="/doctors">Find Doctors</Link>
              <Link to="/patient/appointments">My Appointments</Link>
              <Link to="/patient/prescriptions">My Prescriptions</Link>
            </>
          )}
          {user?.role === 'doctor' && (
            <>
              <Link to="/doctor/dashboard">Dashboard</Link>
              <Link to="/doctor/appointments">Appointments</Link>
            </>
          )}
          {user?.role === 'admin' && (
            <>
              <Link to="/admin/dashboard">Dashboard</Link>
              <Link to="/admin/add-doctor">Add Doctor</Link>
              <Link to="/admin/invoices">Billing & Invoices</Link>
            </>
          )}
          {!user && (
            <>
              <Link to="/patient/login">Patient Login</Link>
              <Link to="/doctor/login">Doctor Login</Link>
              <Link to="/admin/login">Admin Login</Link>
            </>
          )}
        </nav>

        <div className="header-actions">
          {user?.role === 'patient' && (
            <div className="header-notification-wrapper" ref={dropdownRef}>
              <button
                type="button"
                className="header-bell-btn"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="View doctor follow-up notifications"
                title="Doctor Follow-up Notifications"
              >
                <span className="bell-icon">🔔</span>
                {unreadCount > 0 && (
                  <span className="header-notification-badge">{unreadCount}</span>
                )}
              </button>

              {/* Notification Dropdown Panel: Follow-Ups Only */}
              {showNotifications && (
                <div className="header-notification-dropdown">
                  <div className="notification-dropdown-header">
                    <div className="header-title-box">
                      <span className="header-icon">🩺</span>
                      <h4>Doctor Follow-Up Notifications</h4>
                    </div>
                    {unreadCount > 0 && (
                      <span className="header-adherence-pill">
                        {unreadCount} Active
                      </span>
                    )}
                  </div>

                  <div className="notification-dropdown-body">
                    {followUpReminders.length === 0 ? (
                      <div className="empty-notification-box">
                        <span className="empty-icon">✅</span>
                        <p className="empty-notice">No pending doctor follow-up visits.</p>
                        <span className="empty-sub">
                          When a doctor advises a follow-up consultation, timely reminders will appear here.
                        </span>
                      </div>
                    ) : (
                      <div className="followup-items-list">
                        {followUpReminders.map((rem) => (
                          <div key={rem.id} className="notification-followup-item">
                            <div className="followup-top-row">
                              <span className={`countdown-chip ${rem.countdownStatus}`}>
                                ⏳ {rem.countdownLabel}
                              </span>
                              <span className="followup-target-date">{rem.followUpDisplay}</span>
                            </div>

                            <div className="followup-details">
                              <span className="followup-doctor">
                                Dr. {rem.doctorName}
                              </span>
                              <span className="followup-spec">{rem.specialization}</span>
                              {rem.diagnosis && (
                                <p className="followup-diagnosis-snippet">
                                  <strong>Case:</strong> {rem.diagnosis}
                                </p>
                              )}
                            </div>

                            <div className="followup-action-row" style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                              <button
                                type="button"
                                className="btn-book-followup-small"
                                style={{ flex: 1, marginTop: 0 }}
                                onClick={() => {
                                  setShowNotifications(false);
                                  navigate(`/doctors/${rem.doctorId}/book`);
                                }}
                              >
                                📅 1-Click Book Follow-Up
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dismissFollowUpReminder(rem.id);
                                }}
                                title="Dismiss this notification"
                              >
                                🗑️ Dismiss
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="notification-dropdown-footer">
                    <Link
                      to="/patient/appointments"
                      onClick={() => setShowNotifications(false)}
                      className="footer-view-all-link"
                    >
                      View All My Appointments &rarr;
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="user-menu">
              <span className="user-greeting">
                Hello, <strong>{user.name}</strong>
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/patient/register" className="btn btn-primary btn-sm">
                Register as Patient
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
