import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

export default function DoctorDetails() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    fetch(`http://localhost:5000/api/doctors/${id}`)
      .then((response) => response.json())
      .then((data) => setDoctor(data.doctor || null))
      .catch(() => setDoctor(null));
  }, [id]);

  if (!doctor) {
    return (
      <div className="container page-center">
        <h2>Doctor not found</h2>
        <Link to="/doctors">Back to Doctors</Link>
      </div>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const futureDates = (doctor.availableDates || []).filter((d) => d >= todayStr);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="doctor-details-page">
      <div className="container">
        <Link to="/doctors" className="back-link">&larr; Back to Doctors</Link>

        <div className="doctor-profile">
          <div className="doctor-profile-left">
            <img src={doctor.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${doctor.name}`} alt={doctor.name} className="doctor-profile-image" />
            <Card className="rating-card">
              <div className="rating-big">
                <span className="rating-star">&#9733;</span>
                <span className="rating-value">{doctor.rating || 'New'}</span>
              </div>
              <p>{doctor.reviewCount || 0} reviews</p>
            </Card>
          </div>

          <div className="doctor-profile-right">
            <h1>Dr. {doctor.name}</h1>
            <p className="doctor-spec-badge">{doctor.specialization}</p>
            <div className="doctor-info-grid">
              <div className="info-item">
                <span className="info-label">Experience</span>
                <span className="info-value">{doctor.experience} years</span>
              </div>
              <div className="info-item">
                <span className="info-label">Hospital</span>
                <span className="info-value">{doctor.hospital || 'Online consultation'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Consultation Fee</span>
                <span className="info-value">₹{doctor.fees || 500}</span>
              </div>
            </div>
            <p className="doctor-bio">{doctor.bio || 'Professional healthcare services from a qualified specialist.'}</p>

            <Link to={`/doctors/${doctor.id}/book`}>
              <Button size="lg">Book Appointment</Button>
            </Link>
          </div>
        </div>

        <div className="doctor-sections">
          <Card className="doctor-section">
            <h2>Upcoming Available Dates</h2>
            <div className="dates-grid">
              {futureDates.length === 0 ? (
                <p>No upcoming dates are currently listed.</p>
              ) : futureDates.map((date) => (
                <div key={date} className="date-chip">
                  {formatDate(date)} {date === todayStr ? ' (Today)' : ''}
                </div>
              ))}
            </div>
          </Card>

          <Card className="doctor-section">
            <h2>Available Time Slots</h2>
            {futureDates.length === 0 ? (
              <p>No time slots available.</p>
            ) : futureDates.map((date) => (
              <div key={date} className="slots-group">
                <h4>{formatDate(date)} {date === todayStr ? ' (Today)' : ''}</h4>
                <div className="slots-grid">
                  {doctor.timeSlots[date]?.map((slot) => (
                    <span key={slot} className="slot-chip">{slot}</span>
                  ))}
                </div>
              </div>
            ))}
          </Card>

          <Card className="doctor-section">
            <h2>Patient Reviews</h2>
            <div className="reviews-list">
              {(doctor.reviews || []).length === 0 ? (
                <p className="text-muted">No patient reviews yet. Be the first to leave a review after your visit!</p>
              ) : (
                (doctor.reviews || []).map((review) => (
                  <div key={review.id || review._id} className="review-item">
                    <div className="review-header">
                      <span className="review-patient">👤 {review.patient || review.patientName || 'Verified Patient'}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="review-rating">
                          {'\u2605'.repeat(review.rating || 5)}
                        </span>
                        {review.createdAt && (
                          <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {review.createdAt}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="review-comment">"{review.comment}"</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
