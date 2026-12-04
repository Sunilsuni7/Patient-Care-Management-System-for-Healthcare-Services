import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppointments } from '../../context/AppointmentContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import AiBookingAssistant from '../../components/patient/AiBookingAssistant';
import io from 'socket.io-client';

const API_URL = 'http://localhost:5000/api';

// Format seconds into MM:SS
function formatTimer(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return '';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Convert slot string (e.g. "10:00 AM", "02:30 PM") into minutes since midnight
function parseSlotToMinutes(slotStr) {
  const match = slotStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let [, h, m, period] = match;
  let hours = parseInt(h, 10);
  const minutes = parseInt(m, 10);
  if (period.toUpperCase() === 'PM' && hours < 12) hours += 12;
  if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

// Helper: check if a slot on dateStr is in the past compared to system clock
function isSlotInPast(dateStr, slotStr) {
  if (!dateStr || !slotStr) return false;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  // If the date is strictly in the future, slot is valid
  if (dateStr > todayStr) return false;

  // If the date is strictly in the past, slot is past
  if (dateStr < todayStr) return true;

  // If the date is TODAY, compare current system time
  const slotMinutes = parseSlotToMinutes(slotStr);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return slotMinutes <= currentMinutes;
}

export default function BookAppointment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { bookAppointment } = useAppointments();

  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [consultationType, setConsultationType] = useState('In-Person');
  const [symptoms, setSymptoms] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [expiryNotification, setExpiryNotification] = useState('');

  // AI Assistant Modal state
  const [showAiHelp, setShowAiHelp] = useState(false);

  // Slot concurrency state
  const [slotData, setSlotData] = useState({
    allSlots: [],
    bookedSlots: [],
    heldSlots: [],
    patientBookedSlots: [],
    availableSlots: [],
  });
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(null);

  const timerRef = useRef(null);
  const socketRef = useRef(null);
  const activeHoldRef = useRef({ slot: null, date: null, doctorId: null });

  // Keep activeHoldRef in sync for cleanup
  useEffect(() => {
    activeHoldRef.current = {
      slot: selectedSlot,
      date: selectedDate,
      doctorId: doctor?.id,
    };
  }, [selectedSlot, selectedDate, doctor?.id]);

  // Fetch doctor details
  useEffect(() => {
    fetch(`${API_URL}/doctors/${id}`)
      .then((res) => res.json())
      .then((data) => setDoctor(data.doctor || null))
      .catch(() => setDoctor(null));
  }, [id]);

  // Fetch live available slots for selected date
  const fetchAvailability = useCallback(
    async (date, targetDoctorId) => {
      if (!date || !targetDoctorId) return;
      setLoadingSlots(true);
      try {
        const token = localStorage.getItem('healthcare_token');
        const res = await fetch(
          `${API_URL}/appointments/available-slots?doctorId=${targetDoctorId}&date=${date}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const data = await res.json();
        if (res.ok) {
          setSlotData({
            allSlots: data.allSlots || [],
            bookedSlots: data.bookedSlots || [],
            heldSlots: data.heldSlots || [],
            patientBookedSlots: data.patientBookedSlots || [],
            availableSlots: data.availableSlots || [],
          });

          // Check if current slot got taken
          if (selectedSlot) {
            const isBooked = (data.bookedSlots || []).includes(selectedSlot);
            const isHeldByOther = (data.heldSlots || []).some(
              (h) => h.timeSlot === selectedSlot && !h.isHeldByMe
            );
            if (isBooked || isHeldByOther) {
              setSelectedSlot('');
              setHoldSecondsLeft(null);
              clearInterval(timerRef.current);
              setError(`The slot ${selectedSlot} is no longer available.`);
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch slot availability:', err);
      } finally {
        setLoadingSlots(false);
      }
    },
    [selectedSlot]
  );

  // Socket.IO real-time synchronization
  useEffect(() => {
    if (!doctor?.id) return;

    const socket = io('http://localhost:5000', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.emit('join_doctor', doctor.id);

    socket.on('slot_held', (event) => {
      if (event.doctorId === doctor.id && event.date === selectedDate) {
        setSlotData((prev) => {
          const isMe = user?.id && event.patientId === user.id;
          const updatedHeld = [
            ...prev.heldSlots.filter((h) => h.timeSlot !== event.timeSlot),
            { timeSlot: event.timeSlot, expiresAt: event.expiresAt, isHeldByMe: isMe },
          ];
          const updatedAvailable = prev.availableSlots.filter((s) => s !== event.timeSlot);
          return { ...prev, heldSlots: updatedHeld, availableSlots: updatedAvailable };
        });

        if (event.timeSlot === selectedSlot && event.patientId !== user?.id) {
          setSelectedSlot('');
          setHoldSecondsLeft(null);
          clearInterval(timerRef.current);
          setError(`Slot ${event.timeSlot} was just reserved by another patient.`);
        }
      }
    });

    socket.on('slot_released', (event) => {
      if (event.doctorId === doctor.id && event.date === selectedDate) {
        setSlotData((prev) => {
          const updatedHeld = prev.heldSlots.filter((h) => h.timeSlot !== event.timeSlot);
          const isBooked = prev.bookedSlots.includes(event.timeSlot);
          const updatedAvailable = isBooked
            ? prev.availableSlots
            : Array.from(new Set([...prev.availableSlots, event.timeSlot]));
          return { ...prev, heldSlots: updatedHeld, availableSlots: updatedAvailable };
        });
      }
    });

    socket.on('slot_booked', (event) => {
      if (event.doctorId === doctor.id && event.date === selectedDate) {
        setSlotData((prev) => ({
          ...prev,
          bookedSlots: [...prev.bookedSlots.filter((s) => s !== event.timeSlot), event.timeSlot],
          heldSlots: prev.heldSlots.filter((h) => h.timeSlot !== event.timeSlot),
          availableSlots: prev.availableSlots.filter((s) => s !== event.timeSlot),
        }));

        if (event.timeSlot === selectedSlot) {
          setSelectedSlot('');
          setHoldSecondsLeft(null);
          clearInterval(timerRef.current);
          setError(`Slot ${event.timeSlot} was just booked by another patient.`);
        }
      }
    });

    return () => {
      socket.emit('leave_doctor', doctor.id);
      socket.disconnect();
    };
  }, [doctor?.id, selectedDate, selectedSlot, user?.id]);

  // Refresh slots when selectedDate changes
  useEffect(() => {
    if (selectedDate && doctor?.id) {
      fetchAvailability(selectedDate, doctor.id);
    }
  }, [selectedDate, doctor?.id, fetchAvailability]);

  // Release hold helper
  const releaseCurrentHold = useCallback(
    async (slotToRelease, dateToRelease) => {
      if (!doctor?.id || !slotToRelease) return;
      try {
        const token = localStorage.getItem('healthcare_token');
        await fetch(`${API_URL}/appointments/release-slot`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            doctorId: doctor.id,
            date: dateToRelease || selectedDate,
            timeSlot: slotToRelease,
          }),
        });
      } catch (err) {
        console.error('Failed to release hold:', err);
      }
    },
    [doctor?.id, selectedDate]
  );

  // Clean up hold on component unmount or tab close ONLY (do NOT re-run on selectedSlot change!)
  useEffect(() => {
    const handleBeforeUnload = () => {
      const { slot, date, doctorId } = activeHoldRef.current;
      if (slot && date && doctorId) {
        releaseCurrentHold(slot, date);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(timerRef.current);
      const { slot, date, doctorId } = activeHoldRef.current;
      if (slot && date && doctorId) {
        releaseCurrentHold(slot, date);
      }
    };
  }, [releaseCurrentHold]);

  // Start hold countdown
  const startHoldTimer = (seconds = 300, slotHeld = '') => {
    clearInterval(timerRef.current);
    setHoldSecondsLeft(seconds);
    setExpiryNotification('');

    timerRef.current = setInterval(() => {
      setHoldSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          const expiredSlot = slotHeld || activeHoldRef.current.slot;
          setSelectedSlot('');
          setExpiryNotification(
            `⏳ Reservation Expired: Your 5-minute hold for ${expiredSlot} has expired and the slot has been released back for availability. Please select a slot again.`
          );
          if (doctor?.id && selectedDate) {
            fetchAvailability(selectedDate, doctor.id);
          }
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleDateSelect = async (date) => {
    if (date === selectedDate) return;

    if (selectedSlot) {
      await releaseCurrentHold(selectedSlot, selectedDate);
      setSelectedSlot('');
      setHoldSecondsLeft(null);
      clearInterval(timerRef.current);
    }

    setError('');
    setInfoMessage('');
    setExpiryNotification('');
    setSelectedDate(date);
  };

  const handleSlotClick = async (slot) => {
    if (slot === selectedSlot) return;

    if (slotData.bookedSlots.includes(slot)) {
      setError(`Slot ${slot} is already booked.`);
      return;
    }

    if ((slotData.patientBookedSlots || []).includes(slot)) {
      setError(`You already have an appointment scheduled at ${slot} on this date. Multiple bookings for the same time are not permitted.`);
      return;
    }

    const heldEntry = slotData.heldSlots.find((h) => h.timeSlot === slot);
    if (heldEntry && !heldEntry.isHeldByMe) {
      setError(`Slot ${slot} is temporarily reserved by another patient.`);
      return;
    }

    setError('');
    setInfoMessage('');
    setExpiryNotification('');

    if (selectedSlot) {
      await releaseCurrentHold(selectedSlot, selectedDate);
    }

    try {
      const token = localStorage.getItem('healthcare_token');
      const res = await fetch(`${API_URL}/appointments/hold-slot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId: doctor.id,
          date: selectedDate,
          timeSlot: slot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to reserve this slot.');
        fetchAvailability(selectedDate, doctor.id);
        return;
      }

      setSelectedSlot(slot);
      setInfoMessage(`Slot ${slot} reserved for you! Complete booking within 5 minutes.`);
      startHoldTimer(300, slot);

      setSlotData((prev) => ({
        ...prev,
        heldSlots: [
          ...prev.heldSlots.filter((h) => h.timeSlot !== slot),
          { timeSlot: slot, isHeldByMe: true },
        ],
      }));
    } catch (err) {
      setError('Failed to reserve slot. Please try again.');
    }
  };

  const formatDateDDMMYYYY = (dateStr) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedDate || !selectedSlot) {
      setError('Please select an appointment date and time slot');
      return;
    }

    try {
      clearInterval(timerRef.current);
      const slotBeingBooked = selectedSlot;
      setSelectedSlot('');

      const appointment = await bookAppointment({
        doctorId: doctor.id,
        date: selectedDate,
        timeSlot: slotBeingBooked,
        symptoms,
        consultationType,
      });

      navigate('/patient/appointment-confirmation', { state: { appointment } });
    } catch (submitError) {
      setError(submitError.message);
      setSelectedSlot(selectedSlot);
      fetchAvailability(selectedDate, doctor.id);
    }
  };

  if (!doctor) {
    return (
      <div className="container page-center">
        <h2>Doctor not found</h2>
        <Link to="/doctors">Back to Doctors</Link>
      </div>
    );
  }

  // Filter out past dates! Only show today (current date) and future dates
  const todayStr = new Date().toISOString().slice(0, 10);
  const futureDates = (doctor.availableDates || []).filter((d) => d >= todayStr);

  // Display slots, filtering out past time slots on today's date
  const rawDisplaySlots =
    slotData.allSlots.length > 0
      ? slotData.allSlots
      : doctor.timeSlots?.[selectedDate] || [];

  const displaySlots = rawDisplaySlots.filter(
    (slot) => !isSlotInPast(selectedDate, slot)
  );

  const timerProgress = holdSecondsLeft !== null ? Math.max(0, Math.min(100, (holdSecondsLeft / 300) * 100)) : 0;

  return (
    <div className="book-appointment-page">
      <div className="container">
        <Link to={`/doctors/${doctor.id}`} className="back-link">
          &larr; Back to Doctor Profile
        </Link>

        {/* AI Booking Assistant Banner */}
        <div className="ai-booking-help-banner">
          <div className="ai-banner-content">
            <span className="ai-banner-icon">🤖</span>
            <div>
              <strong>Need Help with Symptoms, Specialty or Slots?</strong>
              <p>Our AI Health Assistant analyzes your symptoms, urgency, and matches optimal consultation times.</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline ai-banner-btn"
            onClick={() => setShowAiHelp(true)}
          >
            🤖 Open AI Booking Assistant
          </button>
        </div>

        <div className="page-header">
          <h1>Book Appointment</h1>
          <p>with Dr. {doctor.name} - {doctor.specialization}</p>
        </div>

        {/* Expiry Notification Alert */}
        {expiryNotification && (
          <div className="alert alert-error expiry-alert-banner">
            <span className="expiry-icon">⏳</span>
            <div>
              <strong>Reservation Expired:</strong> {expiryNotification}
            </div>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {infoMessage && <div className="alert alert-info">{infoMessage}</div>}

        <form onSubmit={handleSubmit}>
          {/* Section 1: Consultation Mode (Video vs In-Person) */}
          <Card className="booking-section">
            <div className="section-title-row">
              <h2>1. Choose Consultation Mode</h2>
              <span className="format-hint-badge">Offline or Telehealth</span>
            </div>
            <div className="consultation-mode-grid">
              <div
                className={`consultation-mode-card ${consultationType === 'In-Person' ? 'selected' : ''}`}
                onClick={() => setConsultationType('In-Person')}
              >
                <div className="mode-icon">🏥</div>
                <div className="mode-details">
                  <div className="mode-title">Direct Offline Appointment</div>
                  <p className="mode-desc">In-person visit at hospital clinic desk.</p>
                  <span className="mode-badge offline">🏥 In-Person Clinic Visit</span>
                </div>
                <input
                  type="radio"
                  name="consultationType"
                  checked={consultationType === 'In-Person'}
                  onChange={() => setConsultationType('In-Person')}
                />
              </div>

              <div
                className={`consultation-mode-card ${consultationType === 'Video' ? 'selected' : ''}`}
                onClick={() => setConsultationType('Video')}
              >
                <div className="mode-icon">📹</div>
                <div className="mode-details">
                  <div className="mode-title">Online Video Consultation</div>
                  <p className="mode-desc">Encrypted telehealth video call via WebRTC from home.</p>
                  <span className="mode-badge online">📹 Telehealth Video Call</span>
                </div>
                <input
                  type="radio"
                  name="consultationType"
                  checked={consultationType === 'Video'}
                  onChange={() => setConsultationType('Video')}
                />
              </div>
            </div>
          </Card>

          {/* Section 2: Date Selection (DD/MM/YYYY Dropdown Option) */}
          <Card className="booking-section">
            <div className="section-title-row">
              <h2>2. Select Appointment Date (DD/MM/YYYY)</h2>
              <span className="format-hint-badge">Format: DD/MM/YYYY</span>
            </div>

            <p className="section-desc">
              Choose an available date from the dropdown. Past dates and past timings are strictly restricted.
            </p>

            <div className="date-select-control-box">
              <label htmlFor="appointment-date-dropdown" className="booking-field-label">
                📅 Select Date from Dropdown (DD/MM/YYYY):
              </label>
              <select
                id="appointment-date-dropdown"
                className="date-dropdown-select"
                value={selectedDate}
                onChange={(e) => handleDateSelect(e.target.value)}
              >
                <option value="">-- Choose an Available Date (DD/MM/YYYY) --</option>
                {futureDates.map((date) => {
                  const ddmmyy = formatDateDDMMYYYY(date);
                  const dayName = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' });
                  const isToday = date === todayStr;
                  return (
                    <option key={date} value={date}>
                      {ddmmyy} ({dayName}){isToday ? ' — Today (Current Date)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Selected Date Confirmation */}
            {selectedDate && (
              <div className="selected-date-feedback">
                <span>
                  ✓ Selected Date: <strong>{formatDateDDMMYYYY(selectedDate)}</strong> ({formatDate(selectedDate)})
                </span>
                <span className="valid-date-pill">Valid Date Verified</span>
              </div>
            )}
          </Card>

          {/* Section 3: Time Slot Selection with Real-Time Countdown & Soft Lock */}
          {selectedDate && (
            <Card className="booking-section">
              <h2>3. Select Time Slot</h2>

              {loadingSlots ? (
                <p>Checking live slot availability...</p>
              ) : displaySlots.length === 0 ? (
                <div className="alert alert-info">
                  No upcoming time slots remain for this date. (Past slots for today have already closed). Please pick another future date.
                </div>
              ) : (
                <>
                  <div className="slots-grid selectable">
                    {displaySlots.map((slot) => {
                      const isBooked = slotData.bookedSlots.includes(slot);
                      const heldEntry = slotData.heldSlots.find((h) => h.timeSlot === slot);
                      const isHeldByOther = heldEntry && !heldEntry.isHeldByMe;
                      const isPatientConflict = (slotData.patientBookedSlots || []).includes(slot);
                      const isSelected = selectedSlot === slot;

                      let chipClass = 'slot-chip';
                      let label = slot;

                      if (isSelected) {
                        chipClass += ' selected';
                        label = `${slot} ✓ Held`;
                      } else if (isPatientConflict) {
                        chipClass += ' conflict';
                        label = `${slot} (Your Booking)`;
                      } else if (isBooked) {
                        chipClass += ' booked';
                        label = `${slot} (Booked)`;
                      } else if (isHeldByOther) {
                        chipClass += ' held';
                        label = `${slot} (Reserved)`;
                      }

                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked || isHeldByOther || isPatientConflict}
                          className={chipClass}
                          onClick={() => handleSlotClick(slot)}
                          title={
                            isPatientConflict
                              ? 'You already have another appointment scheduled at this date and time'
                              : isBooked
                              ? 'This slot is already booked'
                              : isHeldByOther
                              ? 'Temporarily reserved by another patient'
                              : isSelected
                              ? 'Held for you'
                              : 'Click to reserve this slot'
                          }
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Patient Appointment Conflict Alert */}
                  {slotData.patientBookedSlots && slotData.patientBookedSlots.length > 0 && (
                    <div className="patient-conflict-notice">
                      <span className="notice-icon">⚠️</span>
                      <div className="notice-text">
                        <strong>Time Conflict Prevention:</strong> You already have an appointment scheduled at{' '}
                        <strong>{slotData.patientBookedSlots.join(', ')}</strong> on this date. Those slot(s) are locked to prevent duplicate bookings.
                      </div>
                    </div>
                  )}

                  {/* 5-Minute Hold Countdown UI */}
                  {selectedSlot && holdSecondsLeft !== null && (
                    <div className="hold-timer-card">
                      <div className="hold-timer-content">
                        <div className="hold-timer-badge pulse">
                          ⏱️ Slot Reserved for You
                        </div>
                        <div className="hold-timer-clock">
                          {formatTimer(holdSecondsLeft)}
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={async () => {
                            await releaseCurrentHold(selectedSlot, selectedDate);
                            setSelectedSlot('');
                            setHoldSecondsLeft(null);
                            clearInterval(timerRef.current);
                          }}
                        >
                          Release Slot
                        </button>
                      </div>

                      {/* Animated Progress Bar */}
                      <div className="hold-progress-bar-bg">
                        <div
                          className="hold-progress-bar-fill"
                          style={{ width: `${timerProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Legend */}
                  <div className="slot-legend">
                    <div className="legend-item">
                      <span className="legend-dot available"></span> Available
                    </div>
                    <div className="legend-item">
                      <span className="legend-dot selected"></span> Reserved by You (5m Hold)
                    </div>
                    <div className="legend-item">
                      <span className="legend-dot held"></span> Held by Another
                    </div>
                    <div className="legend-item">
                      <span className="legend-dot booked"></span> Already Booked
                    </div>
                  </div>
                </>
              )}
            </Card>
          )}

          {/* Section 4: Describe Symptoms */}
          <Card className="booking-section">
            <h2>4. Describe Symptoms (Optional)</h2>
            <textarea
              className="form-input symptoms-textarea"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Briefly describe your symptoms or reason for visit..."
              rows={4}
            />
          </Card>

          {/* Booking Summary */}
          {selectedDate && selectedSlot && (
            <Card className="booking-summary">
              <h2>Booking Summary</h2>
              <div className="summary-grid">
                <div>
                  <strong>Doctor:</strong> Dr. {doctor.name}
                </div>
                <div>
                  <strong>Specialization:</strong> {doctor.specialization}
                </div>
                <div>
                  <strong>Consultation Mode:</strong>{' '}
                  <span className={`mode-badge ${consultationType === 'Video' ? 'online' : 'offline'}`}>
                    {consultationType === 'Video' ? '📹 Video Consultation' : '🏥 In-Person Clinic Visit'}
                  </span>
                </div>
                <div>
                  <strong>Date:</strong> {formatDateDDMMYYYY(selectedDate)} ({formatDate(selectedDate)})
                </div>
                <div>
                  <strong>Time:</strong> {selectedSlot}
                </div>
                <div>
                  <strong>Patient:</strong> {user?.name || 'Patient'}
                </div>
              </div>
              <Button type="submit" size="lg" fullWidth>
                Confirm Booking {holdSecondsLeft ? `(${formatTimer(holdSecondsLeft)} remaining)` : ''}
              </Button>
            </Card>
          )}
        </form>

        {/* AI Booking Assistant Modal */}
        <AiBookingAssistant
          isOpen={showAiHelp}
          onClose={() => setShowAiHelp(false)}
          currentDoctor={doctor}
          onApplyRecommendation={(doc, analysis) => {
            if (analysis.reason) {
              setSymptoms(`Symptoms: ${analysis.specialty} pattern. ${analysis.reason}`);
            }
          }}
        />
      </div>
    </div>
  );
}
