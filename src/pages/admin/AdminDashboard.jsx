import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/doctors', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch doctors');
      }

      const data = await response.json();
      setDoctors(data.doctors || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load doctors');
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (doctorId) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/doctors/${doctorId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete doctor');
      }

      setDoctors((prev) => prev.filter((d) => d.id !== doctorId));
      setDeleteId(null);
    } catch (err) {
      alert(err.message || 'Failed to delete doctor');
    }
  };

  const filteredDoctors = doctors.filter(
    (doctor) =>
      doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage doctors and appointments</p>
          </div>
          <Link to="/admin/add-doctor" className="btn btn-primary">
            + Add New Doctor
          </Link>
        </div>

        <div className="dashboard-stats">
          <div className="stat-card">
            <span className="stat-icon">👨‍⚕️</span>
            <div>
              <h3>{doctors.length}</h3>
              <p>Active Specialists</p>
            </div>
          </div>
          <Link to="/admin/invoices" className="stat-card action-stat-card">
            <span className="stat-icon">🧾</span>
            <div>
              <h3>Billing & Receipts</h3>
              <p>Consultation Invoices (PDF)</p>
            </div>
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="doctors-section">
          <div className="section-header">
            <h2>Doctors List</h2>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search by name, email, or specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
          </div>

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
              <p>Loading doctors...</p>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="empty-state">
              <p>
                {searchTerm
                  ? 'No doctors found matching your search.'
                  : 'No doctors added yet.'}
              </p>
              <Link to="/admin/add-doctor" className="btn btn-primary">
                + Add First Doctor
              </Link>
            </div>
          ) : (
            <div className="doctors-grid">
              {filteredDoctors.map((doctor) => (
                <div key={doctor.id} className="doctor-card">
                  <div className="doctor-header">
                    <div className="doctor-avatar">
                      {doctor.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="doctor-basic">
                      <h3>{doctor.name}</h3>
                      <p className="specialty">{doctor.specialty}</p>
                    </div>
                  </div>

                  <div className="doctor-details">
                    <div className="detail-item">
                      <span className="label">Email:</span>
                      <span className="value">{doctor.email}</span>
                    </div>
                    {doctor.phone && (
                      <div className="detail-item">
                        <span className="label">Phone:</span>
                        <span className="value">{doctor.phone}</span>
                      </div>
                    )}
                    {doctor.experience !== undefined && (
                      <div className="detail-item">
                        <span className="label">Experience:</span>
                        <span className="value">{doctor.experience} years</span>
                      </div>
                    )}
                    {doctor.licenseNumber && (
                      <div className="detail-item">
                        <span className="label">License:</span>
                        <span className="value">{doctor.licenseNumber}</span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="label">Joined:</span>
                      <span className="value">
                        {new Date(doctor.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="doctor-actions">
                    <Link
                      to={`/admin/edit-doctor/${doctor.id}`}
                      className="btn btn-sm btn-secondary"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(doctor.id)}
                      className="btn btn-sm btn-danger"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .admin-dashboard-page {
          padding: 2rem 0;
          min-height: calc(100vh - 200px);
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        }

        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          background: white;
          padding: 2rem;
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .dashboard-header h1 {
          font-size: 2rem;
          margin-bottom: 0.5rem;
        }

        .dashboard-header p {
          color: #666;
        }

        .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .stat-card {
          background: white;
          padding: 1.5rem;
          border-radius: 8px;
          display: flex;
          gap: 1rem;
          align-items: center;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          border-left: 4px solid #007bff;
        }

        .stat-icon {
          font-size: 2.5rem;
        }

        .stat-card h3 {
          font-size: 2rem;
          margin: 0;
          color: #007bff;
        }

        .stat-card p {
          color: #666;
          margin: 0;
        }

        .alert {
          padding: 1rem;
          border-radius: 4px;
          margin-bottom: 1rem;
        }

        .alert-error {
          background-color: #f8d7da;
          color: #721c24;
          border: 1px solid #f5c6cb;
        }

        .doctors-section {
          background: white;
          border-radius: 8px;
          padding: 2rem;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          gap: 1rem;
        }

        .section-header h2 {
          font-size: 1.5rem;
          margin: 0;
        }

        .search-box {
          flex: 1;
          max-width: 400px;
        }

        .search-input {
          width: 100%;
          padding: 0.75rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 1rem;
        }

        .search-input:focus {
          outline: none;
          border-color: #007bff;
          box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
        }

        .loading {
          text-align: center;
          padding: 3rem;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #007bff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 1rem;
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .empty-state {
          text-align: center;
          padding: 3rem;
        }

        .empty-state p {
          color: #666;
          margin-bottom: 1rem;
        }

        .doctors-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 1.5rem;
        }

        .doctor-card {
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 1.5rem;
          transition: all 0.3s;
          display: flex;
          flex-direction: column;
        }

        .doctor-card:hover {
          box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
          transform: translateY(-4px);
          border-color: #007bff;
        }

        .doctor-header {
          display: flex;
          gap: 1rem;
          margin-bottom: 1rem;
          align-items: flex-start;
        }

        .doctor-avatar {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          background: linear-gradient(135deg, #007bff, #0056b3);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          font-weight: bold;
          flex-shrink: 0;
        }

        .doctor-basic h3 {
          font-size: 1.2rem;
          margin: 0 0 0.25rem 0;
          color: #333;
        }

        .specialty {
          color: #007bff;
          font-weight: 600;
          margin: 0;
          font-size: 0.9rem;
        }

        .doctor-details {
          flex: 1;
          margin-bottom: 1rem;
        }

        .detail-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid #e5e7eb;
          font-size: 0.9rem;
        }

        .detail-item:last-child {
          border-bottom: none;
        }

        .detail-item .label {
          font-weight: 600;
          color: #666;
        }

        .detail-item .value {
          color: #333;
          text-align: right;
          flex: 1;
          margin-left: 0.5rem;
        }

        .doctor-actions {
          display: flex;
          gap: 0.5rem;
        }

        .btn {
          padding: 0.5rem 1rem;
          border: none;
          border-radius: 4px;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          text-decoration: none;
          text-align: center;
          display: inline-block;
        }

        .btn-primary {
          background-color: #007bff;
          color: white;
        }

        .btn-primary:hover {
          background-color: #0056b3;
        }

        .btn-secondary {
          background-color: #6c757d;
          color: white;
          flex: 1;
        }

        .btn-secondary:hover {
          background-color: #5a6268;
        }

        .btn-sm {
          padding: 0.4rem 0.8rem;
          font-size: 0.85rem;
        }

        .btn-danger {
          background-color: #dc3545;
          color: white;
          flex: 1;
        }

        .btn-danger:hover {
          background-color: #c82333;
        }

        @media (max-width: 768px) {
          .dashboard-header {
            flex-direction: column;
            text-align: center;
            gap: 1rem;
          }

          .section-header {
            flex-direction: column;
            align-items: stretch;
          }

          .search-box {
            max-width: 100%;
          }

          .doctors-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
