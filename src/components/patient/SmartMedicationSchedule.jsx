import React, { useState } from 'react';
import { useMedication } from '../../context/MedicationContext';

function formatTime12h(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hours = h % 12 || 12;
  return `${hours.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
}

export default function SmartMedicationSchedule() {
  const {
    mealTimes,
    setMealTimes,
    computedSchedule,
    weeklyAdherence,
    markAsTaken,
    addPersonalMedication,
    deletePersonalMedication,
    toggleMedicationReminder,
    totalDoses,
    takenCount,
    adherencePct,
    adherenceHistory,
    playAlarmChime,
  } = useMedication();

  const [filterType, setFilterType] = useState('all'); // 'all', 'prescribed', 'non-prescribed'
  const [showMealSettings, setShowMealSettings] = useState(false);
  const [tempMealTimes, setTempMealTimes] = useState(mealTimes);
  const [showAddModal, setShowAddModal] = useState(false);
  const [testSuccessMsg, setTestSuccessMsg] = useState('');

  // New custom supplement form state
  const [customMed, setCustomMed] = useState({
    name: '',
    dosage: '1 Tablet',
    timingCategory: 'after_breakfast',
    instruction: '',
    category: 'Vitamins & Supplements',
  });

  const handleSaveMealTimes = (e) => {
    e.preventDefault();
    setMealTimes(tempMealTimes);
    setShowMealSettings(false);
  };

  const handleAddCustomSubmit = (e) => {
    e.preventDefault();
    if (!customMed.name.trim()) return;
    addPersonalMedication(customMed);
    setCustomMed({
      name: '',
      dosage: '1 Tablet',
      timingCategory: 'after_breakfast',
      instruction: '',
      category: 'Vitamins & Supplements',
    });
    setShowAddModal(false);
  };

  const handleTestAlarm = () => {
    playAlarmChime();
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('⏰ Medication Alarm Test', {
          body: 'Chime sound played! Your meal-time medication alerts are active and working.',
          icon: '/favicon.ico',
        });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            new Notification('⏰ Medication Alarm Test', {
              body: 'Chime sound played! Your meal-time medication alerts are active and working.',
              icon: '/favicon.ico',
            });
          }
        });
      }
    }
    setTestSuccessMsg('🔔 Chime sounded! Audio & notification alerts verified.');
    setTimeout(() => setTestSuccessMsg(''), 4000);
  };

  // Filtered medication list
  const filteredSchedule = computedSchedule.filter((med) => {
    if (filterType === 'prescribed') return med.type === 'prescribed';
    if (filterType === 'non-prescribed') return med.type === 'non-prescribed';
    return true;
  });

  const dueNowItem = computedSchedule.find((item) => item.isDueNow && item.remindersEnabled);

  return (
    <div className="smart-medication-tracker-card">
      {/* Header */}
      <div className="tracker-top-header">
        <div className="tracker-header-left">
          <span className="tracker-icon">⏰</span>
          <div>
            <h3>Smart Medicine Tracker & Weekly Schedule</h3>
            <p className="tracker-subtitle">
              Manage your assigned non-prescribed wellness supplements, doctor prescriptions, and personalized meal-time alerts.
            </p>
          </div>
        </div>

        <div className="tracker-actions-bar">
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={handleTestAlarm}
            title="Test sound alarm"
          >
            🔊 Test Chime
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => {
              setTempMealTimes(mealTimes);
              setShowMealSettings(!showMealSettings);
            }}
          >
            {showMealSettings ? '✕ Close Times' : '🍽️ Meal Times'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowAddModal(true)}
          >
            ➕ Add Personal Supplement
          </button>
        </div>
      </div>

      {testSuccessMsg && <div className="alert alert-success">{testSuccessMsg}</div>}

      {/* Due Dose Active Banner */}
      {dueNowItem && (
        <div className="due-dose-banner pulse-banner">
          <div className="due-dose-banner-left">
            <span className="due-alarm-bell">🔔</span>
            <div>
              <div className="due-tag">MEDICATION DOSE DUE NOW!</div>
              <strong className="due-medicine-name">
                {dueNowItem.name} — {dueNowItem.dosage}
              </strong>
              <div className="due-timing-context">
                Scheduled: {dueNowItem.offsetLabel} ({dueNowItem.reminderDisplay})
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary pulse-btn"
            onClick={() => markAsTaken(dueNowItem.id)}
          >
            ✓ Mark as Taken
          </button>
        </div>
      )}

      {/* Meal Times Configuration Drawer */}
      {showMealSettings && (
        <div className="meal-times-settings-panel">
          <div className="settings-panel-header">
            <h4>🍽️ Configure Daily Meal Timings</h4>
            <p>Medication alarms adjust automatically around your personal breakfast, lunch, and dinner routine.</p>
          </div>
          <form onSubmit={handleSaveMealTimes} className="meal-times-form">
            <div className="meal-inputs-grid">
              <div className="meal-input-group">
                <label>🌅 Breakfast Time</label>
                <input
                  type="time"
                  value={tempMealTimes.breakfast}
                  onChange={(e) => setTempMealTimes({ ...tempMealTimes, breakfast: e.target.value })}
                  required
                />
                <span className="timing-hint">Currently {formatTime12h(tempMealTimes.breakfast)}</span>
              </div>
              <div className="meal-input-group">
                <label>☀️ Lunch Time</label>
                <input
                  type="time"
                  value={tempMealTimes.lunch}
                  onChange={(e) => setTempMealTimes({ ...tempMealTimes, lunch: e.target.value })}
                  required
                />
                <span className="timing-hint">Currently {formatTime12h(tempMealTimes.lunch)}</span>
              </div>
              <div className="meal-input-group">
                <label>🌆 Dinner Time</label>
                <input
                  type="time"
                  value={tempMealTimes.dinner}
                  onChange={(e) => setTempMealTimes({ ...tempMealTimes, dinner: e.target.value })}
                  required
                />
                <span className="timing-hint">Currently {formatTime12h(tempMealTimes.dinner)}</span>
              </div>
              <div className="meal-input-group">
                <label>🌙 Bedtime</label>
                <input
                  type="time"
                  value={tempMealTimes.bedtime}
                  onChange={(e) => setTempMealTimes({ ...tempMealTimes, bedtime: e.target.value })}
                  required
                />
                <span className="timing-hint">Currently {formatTime12h(tempMealTimes.bedtime)}</span>
              </div>
            </div>
            <div className="settings-btn-row">
              <button type="submit" className="btn btn-sm btn-primary">
                Save & Update Schedule
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setShowMealSettings(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Weekly Tracker Component */}
      <div className="weekly-tracker-section">
        <div className="weekly-tracker-header">
          <div className="weekly-header-title">
            <span className="weekly-icon">📅</span>
            <div>
              <h4>7-Day Weekly Adherence Tracker</h4>
              <p>Daily medication intake consistency and routine adherence</p>
            </div>
          </div>
          <div className="weekly-stats-badge">
            Today: <strong>{takenCount}/{totalDoses} Doses ({adherencePct}%)</strong>
          </div>
        </div>

        <div className="weekly-days-grid">
          {weeklyAdherence.map((day) => (
            <div
              key={day.dateKey}
              className={`weekly-day-card ${day.isToday ? 'today-highlight' : ''} status-${day.status}`}
            >
              <span className="weekly-day-name">{day.dayName}</span>
              <span className="weekly-day-number">{day.dayNumber}</span>
              <div className="weekly-status-bar">
                <div
                  className="weekly-status-fill"
                  style={{ width: `${day.percent}%` }}
                />
              </div>
              <span className="weekly-dose-count">
                {day.taken}/{day.total} taken
              </span>
              <span className={`weekly-chip chip-${day.status}`}>
                {day.isToday ? 'Today' : day.status === 'completed' ? '100%' : day.status === 'partial' ? `${day.percent}%` : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Tabs & Count */}
      <div className="tracker-filter-row">
        <div className="filter-pill-group">
          <button
            type="button"
            className={`filter-pill ${filterType === 'all' ? 'active' : ''}`}
            onClick={() => setFilterType('all')}
          >
            All Medicines ({computedSchedule.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterType === 'prescribed' ? 'active' : ''}`}
            onClick={() => setFilterType('prescribed')}
          >
            🩺 Doctor Prescribed ({computedSchedule.filter((m) => m.type === 'prescribed').length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterType === 'non-prescribed' ? 'active' : ''}`}
            onClick={() => setFilterType('non-prescribed')}
          >
            🌱 Non-Prescribed & Supplements ({computedSchedule.filter((m) => m.type === 'non-prescribed').length})
          </button>
        </div>

        <div className="today-progress-mini">
          <span>Adherence:</span>
          <strong>{takenCount}/{totalDoses} Taken ({adherencePct}%)</strong>
        </div>
      </div>

      {/* Medication Cards Grid */}
      {filteredSchedule.length === 0 ? (
        <div className="empty-meds-view">
          <p>No medicines found in this category.</p>
        </div>
      ) : (
        <div className="medication-cards-grid">
          {filteredSchedule.map((med) => (
            <div
              key={med.id}
              className={`med-dose-card ${med.isTaken ? 'status-taken' : med.isDueNow ? 'status-due' : 'status-pending'}`}
            >
              <div className="med-card-top">
                <div className="med-title-group">
                  <div className="med-badges-row">
                    <span className={`med-type-badge ${med.type === 'prescribed' ? 'badge-rx' : 'badge-otc'}`}>
                      {med.type === 'prescribed' ? '🩺 Doctor Prescribed' : '🌱 Non-Prescribed'}
                    </span>
                    {med.isCustom && <span className="badge-custom">Personal</span>}
                  </div>
                  <h4 className="med-name">{med.name}</h4>
                  <span className="med-dosage-tag">{med.dosage}</span>
                </div>

                <div className="med-alarm-time">
                  <span className="alarm-clock-icon">⏰</span>
                  <span className="alarm-time-value">{med.reminderDisplay}</span>
                </div>
              </div>

              <div className="med-timing-rule">
                <span className="rule-badge">{med.offsetLabel}</span>
                <p className="med-doctor-advice">
                  <strong>Instruction:</strong> "{med.instruction}"
                </p>
                <div className="med-source-label">
                  Assigned By: <em>{med.doctorName}</em>
                </div>
              </div>

              <div className="med-card-footer">
                {/* Reminder toggle */}
                <button
                  type="button"
                  className={`btn-toggle-reminder ${med.remindersEnabled ? 'reminder-on' : 'reminder-off'}`}
                  onClick={() => toggleMedicationReminder(med.id)}
                  title={med.remindersEnabled ? 'Click to mute reminder' : 'Click to enable reminder'}
                >
                  {med.remindersEnabled ? '🔔 Alert On' : '🔕 Alert Off'}
                </button>

                <div className="footer-action-right">
                  {med.isCustom && (
                    <button
                      type="button"
                      className="btn-delete-med"
                      onClick={() => deletePersonalMedication(med.id)}
                      title="Delete this supplement"
                    >
                      🗑️
                    </button>
                  )}

                  {med.isTaken ? (
                    <div className="taken-confirmation">
                      <span className="taken-checkmark">✓</span> Taken ({med.takenAt})
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-sm ${med.isDueNow ? 'btn-primary pulse-btn' : 'btn-outline'}`}
                      onClick={() => markAsTaken(med.id)}
                    >
                      Mark Taken
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recorded Adherence History */}
      <div className="adherence-history-section">
        <div className="history-header-row">
          <h4>📋 Recorded Dose History</h4>
          <span className="history-count-badge">{adherenceHistory.length} Logged Entries</span>
        </div>

        {adherenceHistory.length === 0 ? (
          <p className="no-history-text">No doses logged yet today. Click "Mark Taken" when you take your doses.</p>
        ) : (
          <div className="history-pills-list">
            {adherenceHistory.slice(0, 8).map((entry, idx) => (
              <div key={`${entry.id}-${idx}`} className="history-pill">
                <span className="history-check">✓</span>
                <span className="history-med-name">{entry.medName}</span>
                <span className="history-time">{entry.timeTaken}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Custom Supplement Modal */}
      {showAddModal && (
        <div className="modal-backdrop">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>➕ Add Personal Supplement / Medicine</h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddCustomSubmit} className="add-supplement-form">
              <div className="form-group">
                <label>Medicine / Supplement Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Omega-3 Fish Oil, Zinc 50mg, Melatonin"
                  value={customMed.name}
                  onChange={(e) => setCustomMed({ ...customMed, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Dosage</label>
                  <input
                    type="text"
                    placeholder="e.g., 1 Capsule, 2 Drops"
                    value={customMed.dosage}
                    onChange={(e) => setCustomMed({ ...customMed, dosage: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={customMed.category}
                    onChange={(e) => setCustomMed({ ...customMed, category: e.target.value })}
                  >
                    <option value="Vitamins & Supplements">Vitamins & Supplements</option>
                    <option value="Mineral">Mineral Support</option>
                    <option value="Herbal / Natural">Herbal / Natural</option>
                    <option value="Digestive Health">Digestive Health</option>
                    <option value="Other">Other Personal Medication</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Meal-Time Routine</label>
                <select
                  value={customMed.timingCategory}
                  onChange={(e) => setCustomMed({ ...customMed, timingCategory: e.target.value })}
                >
                  <option value="before_breakfast">10 mins Before Breakfast (Empty Stomach)</option>
                  <option value="after_breakfast">30 mins After Breakfast (Morning)</option>
                  <option value="before_lunch">10 mins Before Lunch</option>
                  <option value="after_lunch">30 mins After Lunch (Noon)</option>
                  <option value="before_dinner">10 mins Before Dinner</option>
                  <option value="after_dinner">30 mins After Dinner (Evening)</option>
                  <option value="bedtime">At Bedtime (Night)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Personal Instructions / Notes</label>
                <input
                  type="text"
                  placeholder="e.g., Take with a full glass of water"
                  value={customMed.instruction}
                  onChange={(e) => setCustomMed({ ...customMed, instruction: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-primary">
                  Save to My Schedule
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
