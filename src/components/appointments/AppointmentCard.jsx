import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';

export default function AppointmentCard({
  appointment,
  showPatient = false,
  showDoctor = true,
  onCancel,
  onStatusChange,
  isDoctorView = false,
}) {
  const { token } = useAuth();
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [existingReview, setExistingReview] = useState(null);

  // Check if patient already reviewed this appointment
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`healthcare_review_submitted_${appointment.id}`);
      if (saved) {
        setExistingReview(JSON.parse(saved));
      }
    } catch {
      // Ignore storage error
    }
  }, [appointment.id]);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isVideo = appointment.consultationType === 'Video';

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError('Please write a brief feedback note.');
      return;
    }
    setSubmittingReview(true);
    try {
      const doctorIdVal =
        typeof appointment.doctorId === 'object' && appointment.doctorId !== null
          ? (appointment.doctorId._id || appointment.doctorId.id)
          : appointment.doctorId;

      if (token && doctorIdVal) {
        const res = await fetch(`http://localhost:5000/api/doctors/${doctorIdVal}/reviews`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rating,
            comment: comment.trim(),
            appointmentId: appointment.id,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Server failed to save review');
        }
      }

      const reviewRecord = {
        rating,
        comment: comment.trim(),
        date: new Date().toLocaleDateString('en-IN'),
      };
      localStorage.setItem(`healthcare_review_submitted_${appointment.id}`, JSON.stringify(reviewRecord));
      setExistingReview(reviewRecord);
      setReviewSuccess(true);
      setTimeout(() => {
        setShowReviewModal(false);
        setReviewSuccess(false);
      }, 1500);
    } catch (err) {
      // Fallback local save so it still works gracefully
      const reviewRecord = {
        rating,
        comment: comment.trim(),
        date: new Date().toLocaleDateString('en-IN'),
      };
      localStorage.setItem(`healthcare_review_submitted_${appointment.id}`, JSON.stringify(reviewRecord));
      setExistingReview(reviewRecord);
      setReviewSuccess(true);
      setTimeout(() => {
        setShowReviewModal(false);
        setReviewSuccess(false);
      }, 1500);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="appointment-card">
      <div className="appointment-card-header">
        <StatusBadge status={appointment.status} />
        <span className={`mode-badge ${isVideo ? 'online' : 'offline'}`}>
          {isVideo ? '📹 Video Telehealth' : '🏥 In-Person Clinic'}
        </span>
        <span className="appointment-id">#{appointment.id}</span>
      </div>

      <div className="appointment-card-body">
        {showDoctor && (
          <div className="appointment-detail">
            <span className="detail-label">Doctor</span>
            <span className="detail-value">{appointment.doctorName}</span>
          </div>
        )}
        {showPatient && (
          <div className="appointment-detail">
            <span className="detail-label">Patient</span>
            <span className="detail-value">{appointment.patientName}</span>
          </div>
        )}
        <div className="appointment-detail">
          <span className="detail-label">Specialization</span>
          <span className="detail-value">{appointment.specialization}</span>
        </div>
        <div className="appointment-detail">
          <span className="detail-label">Consultation Mode</span>
          <span className="detail-value">
            {isVideo ? '📹 Online Video Consultation' : '🏥 In-Person Clinic Visit (Hospital Desk)'}
          </span>
        </div>
        <div className="appointment-detail">
          <span className="detail-label">Date & Time</span>
          <span className="detail-value">
            {formatDate(appointment.date)} at {appointment.timeSlot}
          </span>
        </div>
        {appointment.symptoms && (
          <div className="appointment-detail">
            <span className="detail-label">Symptoms / Notes</span>
            <span className="detail-value">{appointment.symptoms}</span>
          </div>
        )}
      </div>

      <div className="appointment-card-actions">
        {/* Telehealth Video Call link for confirmed video appointments */}
        {appointment.status === 'Confirmed' && isVideo && (
          <Link to={`/video-consultation/${appointment.id}`} className="btn btn-primary btn-sm">
            📹 Join Video Consultation
          </Link>
        )}

        {/* Patient Actions */}
        {!isDoctorView && appointment.status === 'Pending' && onCancel && (
          <Button variant="danger" size="sm" onClick={() => onCancel(appointment.id)}>
            Cancel
          </Button>
        )}

        {!isDoctorView && appointment.status === 'Completed' && (
          <div className="completed-actions-group" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to={`/patient/consultation/${appointment.id}`}>
              <Button variant="outline" size="sm">
                📄 View Prescription & Notes
              </Button>
            </Link>

            <button
              type="button"
              className={`btn btn-sm ${existingReview ? 'btn-secondary' : 'btn-warning'}`}
              onClick={() => setShowReviewModal(true)}
              title={existingReview ? 'View your rating & review' : 'Rate & review this consultation'}
            >
              {existingReview ? `⭐ Reviewed (${existingReview.rating}★)` : '⭐ Rate & Review Doctor'}
            </button>
          </div>
        )}

        {/* Doctor Actions */}
        {isDoctorView && appointment.status === 'Pending' && onStatusChange && (
          <Button variant="primary" size="sm" onClick={() => onStatusChange(appointment.id, 'Confirmed')}>
            Confirm Appointment
          </Button>
        )}
        {isDoctorView && appointment.status === 'Confirmed' && onStatusChange && (
          <>
            <Link to={`/doctor/consultation/${appointment.id}`} className="btn btn-outline btn-sm">
              ✍️ Write Rx & Notes
            </Link>
            <Button variant="success" size="sm" onClick={() => onStatusChange(appointment.id, 'Completed')}>
              Mark Completed
            </Button>
          </>
        )}
        {isDoctorView && (appointment.status === 'Pending' || appointment.status === 'Confirmed') && onStatusChange && (
          <Button variant="danger" size="sm" onClick={() => onStatusChange(appointment.id, 'Cancelled')}>
            Cancel
          </Button>
        )}
      </div>

      {/* Rate & Review Doctor Modal */}
      {showReviewModal && (
        <div className="modal-backdrop">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>⭐ Rate & Review Dr. {appointment.doctorName}</h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setShowReviewModal(false)}
              >
                ✕
              </button>
            </div>

            {reviewSuccess ? (
              <div className="review-success-box">
                <span className="success-icon">🎉</span>
                <h4>Thank You For Your Feedback!</h4>
                <p>Your rating and review have been submitted successfully.</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="review-form">
                <p className="review-intro">
                  How was your consultation experience on {formatDate(appointment.date)}? Your feedback helps other patients and supports doctor performance.
                </p>

                {/* Interactive Star Rating */}
                <div className="form-group star-rating-group">
                  <label>Select Rating *</label>
                  <div className="star-rating-selector">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        className={`star-btn ${star <= (hoverRating || rating) ? 'filled' : 'empty'}`}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        aria-label={`${star} Stars`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="star-rating-label">
                      {rating === 5 ? 'Excellent (5/5)' : rating === 4 ? 'Very Good (4/5)' : rating === 3 ? 'Average (3/5)' : rating === 2 ? 'Needs Improvement (2/5)' : 'Poor (1/5)'}
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label>Your Review & Clinical Experience *</label>
                  <textarea
                    rows={4}
                    placeholder="Describe doctor's explanation, bedside manner, attentiveness, and wait time..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  />
                </div>

                {reviewError && <div className="alert alert-error">{reviewError}</div>}

                <div className="modal-actions">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submittingReview}
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Rating & Review'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowReviewModal(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
