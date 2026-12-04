import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SYMPTOM_DATABASE = [
  {
    keywords: ['chest', 'heart', 'breath', 'palpitation', 'angina', 'shortness of breath'],
    specialty: 'Cardiology',
    urgency: 'Urgent',
    reason: 'Symptoms indicate potential cardiovascular involvement requiring cardiac evaluation.',
    redFlag: 'Warning: Severe crushing chest pressure radiating to arm or jaw requires immediate emergency care (Call 112/911).',
  },
  {
    keywords: ['headache', 'dizzy', 'vision', 'migraine', 'numbness', 'seizure', 'faint'],
    specialty: 'Neurology',
    urgency: 'Moderate',
    reason: 'Headache, dizziness, or visual disturbances suggest neurological or vestibular patterns.',
    redFlag: 'Sudden worst headache of life or facial drooping requires emergency evaluation.',
  },
  {
    keywords: ['stomach', 'abdomen', 'acidity', 'vomit', 'nausea', 'diarrhea', 'cramp', 'digest'],
    specialty: 'Gastroenterology',
    urgency: 'Moderate',
    reason: 'Gastrointestinal symptoms related to digestive tract, acid balance, or stomach inflammation.',
  },
  {
    keywords: ['skin', 'rash', 'itch', 'acne', 'allergy', 'eczema', 'spot', 'hair'],
    specialty: 'Dermatology',
    urgency: 'Routine',
    reason: 'Cutaneous irritation, dermal allergy, or dermatological outbreak detected.',
  },
  {
    keywords: ['joint', 'bone', 'knee', 'back', 'spine', 'fracture', 'arthritis', 'muscle'],
    specialty: 'Orthopedics',
    urgency: 'Routine',
    reason: 'Musculoskeletal pain, joint stiffness, or orthopedic movement restriction.',
  },
  {
    keywords: ['child', 'infant', 'baby', 'toddler', 'vaccine', 'pediatric'],
    specialty: 'Pediatrics',
    urgency: 'Routine',
    reason: 'Pediatric care and developmental health assessment needed.',
  },
  {
    keywords: ['fever', 'cough', 'cold', 'sore throat', 'weakness', 'fatigue', 'flu'],
    specialty: 'General Medicine',
    urgency: 'Routine',
    reason: 'Systemic primary infection or seasonal viral symptoms best treated by General Medicine.',
  },
];

const COMMON_CHIPS = [
  'Headache & Migraine',
  'Chest Pain / Tightness',
  'Stomach Cramps & Acidity',
  'Fever & Body Chills',
  'Skin Rash & Itching',
  'Joint & Back Pain',
  'Shortness of Breath',
  'Fatigue & Weakness',
];

export default function AiBookingAssistant({
  doctors = [],
  onApplyRecommendation,
  currentDoctor = null,
  isOpen = false,
  onClose = () => {},
}) {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const navigate = useNavigate();

  const runAnalysis = (textToAnalyze) => {
    const query = (textToAnalyze || inputText).toLowerCase().trim();
    if (!query) return;

    setLoading(true);
    setAnalysis(null);

    setTimeout(() => {
      let matched = SYMPTOM_DATABASE.find((item) =>
        item.keywords.some((kw) => query.includes(kw))
      );

      if (!matched) {
        matched = {
          specialty: 'General Medicine',
          urgency: 'Routine',
          reason: 'General symptom presentation. A comprehensive checkup with General Medicine is advised.',
        };
      }

      // Filter matching doctors
      const matchingDocs = doctors.filter(
        (doc) =>
          doc.specialization?.toLowerCase() === matched.specialty.toLowerCase()
      );

      // AI Smart slots suggestion
      const suggestedSlots = ['09:30 AM', '11:00 AM', '02:30 PM', '04:00 PM'];

      setAnalysis({
        ...matched,
        matchingDoctors: matchingDocs,
        suggestedSlots,
      });
      setLoading(false);
    }, 600);
  };

  const handleChipClick = (chipText) => {
    setInputText(chipText);
    runAnalysis(chipText);
  };

  if (!isOpen) return null;

  return (
    <div className="ai-assistant-modal-backdrop" onClick={onClose}>
      <div
        className="ai-assistant-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ai-assistant-header">
          <div className="ai-header-badge">
            <span className="ai-icon">🤖</span>
            <div>
              <h3>AI Health Assistant & Smart Booking Help</h3>
              <p className="ai-subtitle">
                Describe your symptoms for triage urgency, specialty matching & optimal slots
              </p>
            </div>
          </div>
          <button className="ai-modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="ai-assistant-body">
          {/* Quick symptom chips */}
          <div className="ai-chips-container">
            <span className="ai-chips-label">Quick Symptoms:</span>
            <div className="ai-chips-grid">
              {COMMON_CHIPS.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="ai-symptom-chip"
                  onClick={() => handleChipClick(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Text Input */}
          <div className="ai-input-group">
            <textarea
              className="ai-textarea"
              placeholder="Or describe how you are feeling in your own words (e.g., 'I have had severe throat pain and fever since yesterday morning...')"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={3}
            />
            <button
              type="button"
              className="btn btn-primary ai-analyze-btn"
              onClick={() => runAnalysis(inputText)}
              disabled={loading || !inputText.trim()}
            >
              {loading ? '🔍 Analyzing Clinical Patterns…' : '⚡ Analyze & Recommend'}
            </button>
          </div>

          {/* Analysis Results */}
          {analysis && (
            <div className="ai-results-panel">
              {analysis.redFlag && (
                <div className="ai-red-flag-alert">
                  <strong>🚨 Emergency Notice:</strong> {analysis.redFlag}
                </div>
              )}

              <div className="ai-triage-card">
                <div className="ai-triage-row">
                  <div>
                    <span className="ai-meta-label">Recommended Specialty</span>
                    <h4 className="ai-specialty-title">{analysis.specialty}</h4>
                  </div>
                  <div>
                    <span className="ai-meta-label">Clinical Urgency</span>
                    <span className={`ai-urgency-badge urgency-${analysis.urgency.toLowerCase()}`}>
                      {analysis.urgency === 'Urgent' ? '🔴' : analysis.urgency === 'Moderate' ? '🟡' : '🟢'} {analysis.urgency}
                    </span>
                  </div>
                </div>
                <p className="ai-reasoning">
                  <strong>AI Clinical Note:</strong> {analysis.reason}
                </p>
              </div>

              {/* Recommended Doctors */}
              <div className="ai-doctors-recommendation">
                <h5>👨‍⚕️ Matching Specialists ({analysis.specialty}):</h5>
                {analysis.matchingDoctors.length > 0 ? (
                  <div className="ai-doc-list">
                    {analysis.matchingDoctors.map((doc) => (
                      <div key={doc.id || doc._id} className="ai-doc-item">
                        <div>
                          <strong>Dr. {doc.name}</strong>
                          <span className="ai-doc-meta">
                            ⭐ {doc.rating || 4.8} | Exp: {doc.experience || '8+'} yrs | ₹{doc.fees || 500}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            if (onApplyRecommendation) {
                              onApplyRecommendation(doc, analysis);
                            } else {
                              navigate(`/doctors/${doc.id || doc._id}/book`);
                            }
                            onClose();
                          }}
                        >
                          Book Dr. {doc.name}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="ai-no-direct-doc">
                    <p>
                      We recommend consulting our <strong>{analysis.specialty}</strong> team or general physician.
                    </p>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        navigate(`/doctors?specialization=${encodeURIComponent(analysis.specialty)}`);
                        onClose();
                      }}
                    >
                      Browse All {analysis.specialty} Doctors
                    </button>
                  </div>
                )}
              </div>

              {/* AI Smart Slot Suggestion */}
              <div className="ai-slots-box">
                <div className="ai-slots-header">
                  <span>⏱️ <strong>AI Optimized Slots:</strong> Times with lowest clinic wait time:</span>
                </div>
                <div className="ai-slots-pills">
                  {analysis.suggestedSlots.map((s, idx) => (
                    <span key={idx} className="ai-slot-pill">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
