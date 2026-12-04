import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const SPECIALTIES = [
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Orthopedics',
  'Neurology',
  'Psychiatry',
  'General Medicine',
  'Surgery',
  'ENT',
  'Ophthalmology',
  'Dentistry',
  'Gastroenterology',
];

export default function AdminAddDoctor() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    specialty: '',
    phone: '',
    experience: '',
    licenseNumber: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    setTempPassword('');

    try {
      // Validate required fields
      if (!formData.name || !formData.email || !formData.specialty) {
        setError('Name, email, and specialty are required');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/admin/create-doctor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email.toLowerCase(),
          specialty: formData.specialty,
          phone: formData.phone || undefined,
          experience: formData.experience ? parseInt(formData.experience) : undefined,
          licenseNumber: formData.licenseNumber || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to create doctor');
        setLoading(false);
        return;
      }

      // Success
      setSuccess('Doctor created successfully!');
      setTempPassword(data.temporaryPassword);
      setFormData({
        name: '',
        email: '',
        specialty: '',
        phone: '',
        experience: '',
        licenseNumber: '',
      });

      // Optionally redirect after a delay
      setTimeout(() => {
        navigate('/admin/doctors');
      }, 3000);
    } catch (err) {
      setError(err.message || 'An error occurred while creating the doctor');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(tempPassword);
    alert('Temporary password copied to clipboard!');
  };

  return (
    <div className="admin-add-doctor-page">
      <div className="container">
        <div className="page-header">
          <h1>Add New Doctor</h1>
          <p>Register a new doctor to the system</p>
        </div>

        <div className="form-container">
          <form onSubmit={handleSubmit} className="admin-form">
            {/* Doctor Information */}
            <div className="form-section">
              <h2>Doctor Information</h2>

              <div className="form-group">
                <label htmlFor="name">Full Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter doctor's full name"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter doctor's email"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="specialty">Medical Specialty *</label>
                <select
                  id="specialty"
                  name="specialty"
                  value={formData.specialty}
                  onChange={handleChange}
                  required
                  disabled={loading}
                >
                  <option value="">Select a specialty</option>
                  {SPECIALTIES.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter doctor's phone number"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="experience">Years of Experience</label>
                <input
                  type="number"
                  id="experience"
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  placeholder="Enter years of experience"
                  min="0"
                  max="100"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="licenseNumber">Medical License Number</label>
                <input
                  type="text"
                  id="licenseNumber"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  placeholder="Enter medical license number"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Error Message */}
            {error && <div className="alert alert-error">{error}</div>}

            {/* Success Message with Temporary Password */}
            {success && (
              <div className="alert alert-success">
                <p>{success}</p>
                {tempPassword && (
                  <div className="temp-password-container">
                    <p className="temp-password-label">Temporary Password:</p>
                    <div className="temp-password-display">
                      <code>
                        {showPassword
                          ? tempPassword
                          : '•'.repeat(tempPassword.length)}
                      </code>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="toggle-btn"
                      >
                        {showPassword ? '👁️ Hide' : '👁️ Show'}
                      </button>
                      <button
                        type="button"
                        onClick={copyToClipboard}
                        className="copy-btn"
                      >
                        📋 Copy
                      </button>
                    </div>
                    <p className="temp-password-note">
                      Share this password with the doctor. They must change it on
                      their first login.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Doctor Account'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/admin/doctors')}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>

      <style>{`
        .admin-add-doctor-page {
          padding: 2rem 0;
          min-height: calc(100vh - 200px);
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        }

        .form-container {
          background: white;
          border-radius: 8px;
          padding: 2rem;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          max-width: 600px;
          margin: 2rem auto;
        }

        .admin-form {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .form-section {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .form-section h2 {
          font-size: 1.3rem;
          color: #333;
          margin-bottom: 0.5rem;
          border-bottom: 2px solid #007bff;
          padding-bottom: 0.5rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .form-group label {
          font-weight: 600;
          color: #333;
          font-size: 0.95rem;
        }

        .form-group input,
        .form-group select {
          padding: 0.75rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 1rem;
          font-family: inherit;
          transition: border-color 0.3s;
        }

        .form-group input:focus,
        .form-group select:focus {
          outline: none;
          border-color: #007bff;
          box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
        }

        .form-group input:disabled,
        .form-group select:disabled {
          background-color: #f5f5f5;
          cursor: not-allowed;
        }

        .alert {
          padding: 1rem;
          border-radius: 4px;
          margin-top: 1rem;
        }

        .alert-error {
          background-color: #f8d7da;
          color: #721c24;
          border: 1px solid #f5c6cb;
        }

        .alert-success {
          background-color: #d4edda;
          color: #155724;
          border: 1px solid #c3e6cb;
        }

        .temp-password-container {
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid rgba(0, 0, 0, 0.1);
        }

        .temp-password-label {
          font-weight: 600;
          margin-bottom: 0.5rem;
          font-size: 0.9rem;
        }

        .temp-password-display {
          display: flex;
          gap: 0.5rem;
          align-items: center;
          background: white;
          padding: 0.75rem;
          border-radius: 4px;
          border: 1px solid rgba(0, 0, 0, 0.1);
        }

        .temp-password-display code {
          flex: 1;
          font-family: 'Courier New', monospace;
          font-weight: bold;
          word-break: break-all;
        }

        .toggle-btn,
        .copy-btn {
          padding: 0.5rem 0.75rem;
          border: none;
          background: #007bff;
          color: white;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.85rem;
          white-space: nowrap;
          transition: background-color 0.2s;
        }

        .toggle-btn:hover,
        .copy-btn:hover {
          background-color: #0056b3;
        }

        .temp-password-note {
          font-size: 0.85rem;
          margin-top: 0.75rem;
          font-style: italic;
        }

        .form-actions {
          display: flex;
          gap: 1rem;
          margin-top: 1rem;
        }

        .btn {
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 4px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          flex: 1;
        }

        .btn-primary {
          background-color: #007bff;
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background-color: #0056b3;
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0, 123, 255, 0.3);
        }

        .btn-secondary {
          background-color: #6c757d;
          color: white;
        }

        .btn-secondary:hover:not(:disabled) {
          background-color: #5a6268;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .page-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .page-header h1 {
          font-size: 2rem;
          color: #333;
          margin-bottom: 0.5rem;
        }

        .page-header p {
          color: #666;
          font-size: 1.1rem;
        }
      `}</style>
    </div>
  );
}
